const {
  buildResponse,
  buildErrorResponse,
  getItem,
  updateItem,
  publishEvent,
  getTimestamp,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to assign a claim to an adjuster
 */
exports.handler = async (event) => {
  console.log('Assign Claim Event:', JSON.stringify(event, null, 2));

  try {
    const body = JSON.parse(event.body);
    const user = getUserFromEvent(event);

    if (!body.claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    if (!body.adjusterId) {
      return buildErrorResponse(400, 'Adjuster ID is required');
    }

    // Get existing claim
    const claim = await getItem(process.env.CLAIMS_TABLE, { claimId: body.claimId });

    if (!claim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    // Get adjuster
    const adjuster = await getItem(process.env.ADJUSTERS_TABLE, { adjusterId: body.adjusterId });

    if (!adjuster) {
      return buildErrorResponse(404, 'Adjuster not found');
    }

    const timestamp = getTimestamp();

    // Update claim with adjuster assignment
    const updatedClaim = await updateItem(
      process.env.CLAIMS_TABLE,
      { claimId: body.claimId },
      'SET assignedTo = :adjusterId, assignedAt = :timestamp, updatedAt = :timestamp',
      {
        ':adjusterId': body.adjusterId,
        ':timestamp': timestamp,
      }
    );

    // Publish event
    await publishEvent('ClaimAssigned', {
      claimId: body.claimId,
      claimantId: claim.claimantId,
      adjusterId: body.adjusterId,
      adjusterEmail: adjuster.email,
      timestamp,
      assignedBy: user ? user.email : 'system',
    });

    console.log(`Claim ${body.claimId} assigned to adjuster ${body.adjusterId}`);

    return buildResponse(200, {
      message: 'Claim assigned successfully',
      claim: updatedClaim,
    });
  } catch (error) {
    console.error('Error assigning claim:', error);
    return buildErrorResponse(500, 'Failed to assign claim', error);
  }
};
