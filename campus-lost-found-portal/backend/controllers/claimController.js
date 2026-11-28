import { repo } from '../config/repository.js';
import { asTrimmedString, isValidId, sanitizePlainText } from '../utils/validators.js';
import { sendOptionalEmail } from '../utils/mailer.js';

export async function submitClaim(req, res, next) {
  try {
    const itemId = asTrimmedString(req.body.itemId, 64);
    const description = sanitizePlainText(req.body.description, 1200);
    const verificationDetails = sanitizePlainText(req.body.verificationDetails, 800);

    if (!isValidId(itemId)) {
      return res.status(400).json({ success: false, message: 'Valid item ID is required.' });
    }
    if (!description || description.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please explain why this item belongs to you (at least 10 characters).',
      });
    }
    if (!verificationDetails || verificationDetails.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide specific verification details (serial number, contents, or unique marks).',
      });
    }

    const item = await repo.findItemById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item listing not found.' });
    }
    if (['Claimed', 'Returned', 'Closed'].includes(item.status)) {
      return res.status(400).json({
        success: false,
        message: `Claims cannot be submitted because this item is already ${item.status}.`,
      });
    }
    if (String(item.reporterId) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit a claim on your own report.',
      });
    }

    const existingClaim = await repo.findClaimByItemAndClaimant(itemId, req.user.id);
    if (existingClaim) {
      return res.status(409).json({
        success: false,
        message: 'You have already submitted a claim for this item.',
      });
    }

    const claim = await repo.createClaim({
      itemId,
      claimantId: req.user.id,
      description,
      verificationDetails,
    });

    if (item.status === 'Open') {
      await repo.updateItem(itemId, { status: 'Claim Pending' });
    }

    // Notify item reporter
    await repo.createNotification({
      userId: item.reporterId,
      title: `New Claim Submitted for ${item.itemName}`,
      message: `${req.user.name} (${req.user.studentId}) submitted a verification claim for "${item.itemName}".`,
      type: 'claim_submitted',
      relatedItemId: item.id,
    });

    return res.status(201).json({
      success: true,
      message: 'Claim submitted successfully and sent for verification.',
      claim,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyClaims(req, res, next) {
  try {
    const status = asTrimmedString(req.query.status, 20);
    const claims = await repo.listClaims({
      claimantId: req.user.id,
      status: status || undefined,
    });
    return res.json({ success: true, claims });
  } catch (err) {
    next(err);
  }
}

export async function getClaimsOnMyItems(req, res, next) {
  try {
    const claims = await repo.listClaims({ reporterId: req.user.id });
    return res.json({ success: true, claims });
  } catch (err) {
    next(err);
  }
}

export async function reviewClaim(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid claim identifier.' });
    }

    const decision = asTrimmedString(req.body.status, 20);
    const adminResponse = sanitizePlainText(req.body.adminResponse, 600);
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Claim decision must be Approved or Rejected.',
      });
    }

    const claim = await repo.findClaimById(id);
    if (!claim) {
      return res.status(404).json({ success: false, message: 'Claim not found.' });
    }

    const item = claim.item || (await repo.findItemById(claim.itemId));
    if (!item) {
      return res.status(404).json({ success: false, message: 'Associated item not found.' });
    }

    const isOwner = String(item.reporterId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the item reporter or an administrator can review this claim.',
      });
    }

    if (claim.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This claim has already been ${claim.status.toLowerCase()}.`,
      });
    }

    const updatedClaim = await repo.updateClaim(id, {
      status: decision,
      adminResponse:
        adminResponse ||
        (decision === 'Approved'
          ? 'Verification approved. Please coordinate recovery with the Student Affairs desk.'
          : 'Verification details did not match the reported item.'),
      reviewedBy: req.user.id,
      reviewedAt: new Date().toISOString(),
    });

    // Update item status and reject competing pending claims if approved
    if (decision === 'Approved') {
      await repo.updateItem(item.id || item._id, { status: 'Claimed' });
      const otherClaims = await repo.listClaims({ itemId: item.id || item._id, status: 'Pending' });
      for (const other of otherClaims) {
        if (String(other.id) !== String(id)) {
          await repo.updateClaim(other.id, {
            status: 'Rejected',
            adminResponse: 'Another claimant verified ownership of this item.',
            reviewedBy: req.user.id,
            reviewedAt: new Date().toISOString(),
          });
          await repo.createNotification({
            userId: other.claimantId,
            title: `Claim Update: ${item.itemName}`,
            message: `Your claim for "${item.itemName}" was closed because ownership was verified by another claimant.`,
            type: 'claim_rejected',
            relatedItemId: item.id || item._id,
          });
        }
      }
    } else {
      const remainingPending = await repo.listClaims({ itemId: item.id || item._id, status: 'Pending' });
      if (remainingPending.length === 0) {
        await repo.updateItem(item.id || item._id, { status: 'Open' });
      }
    }

    await repo.createNotification({
      userId: claim.claimantId,
      title: `Claim ${decision}: ${item.itemName}`,
      message:
        decision === 'Approved'
          ? `Your claim for "${item.itemName}" has been approved. ${updatedClaim.adminResponse}`
          : `Your claim for "${item.itemName}" was not approved. ${updatedClaim.adminResponse}`,
      type: decision === 'Approved' ? 'claim_approved' : 'claim_rejected',
      relatedItemId: item.id || item._id,
    });

    const claimantUser = await repo.findUserById(claim.claimantId);
    if (claimantUser) {
      await sendOptionalEmail({
        to: claimantUser.email,
        subject: `Sai University Lost & Found — Claim ${decision}: ${item.itemName}`,
        text: `Hello ${claimantUser.name}, your claim for "${item.itemName}" has been ${decision.toLowerCase()}. Note: ${updatedClaim.adminResponse}`,
      });
    }

    return res.json({
      success: true,
      message: `Claim ${decision.toLowerCase()} successfully.`,
      claim: updatedClaim,
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmItemReturned(req, res, next) {
  try {
    const { itemId } = req.params;
    if (!isValidId(itemId)) {
      return res.status(400).json({ success: false, message: 'Invalid item identifier.' });
    }

    const item = await repo.findItemById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    const isOwner = String(item.reporterId) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the reporter or an administrator can confirm recovery.',
      });
    }

    const updated = await repo.updateItem(itemId, { status: 'Returned' });

    await repo.createNotification({
      userId: item.reporterId,
      title: `Item Marked Returned: ${item.itemName}`,
      message: `"${item.itemName}" has been confirmed as returned and closed in the recovery log.`,
      type: 'item_status',
      relatedItemId: item.id,
    });

    return res.json({
      success: true,
      message: 'Item marked as Returned.',
      item: updated,
    });
  } catch (err) {
    next(err);
  }
}
