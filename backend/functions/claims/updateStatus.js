const {
  buildResponse,
  buildErrorResponse,
  getItem,
  updateItem,
  publishEvent,
  getTimestamp,
  ClaimStatus,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to update claim status
 */
exports.handler = async (event) => {
  console.log('Update Claim Status Event:', JSON.stringify(event, null, 2));

  try {
    const claimId = event.pathParameters.claimId;
    const body = JSON.parse(event.body);
    const user = getUserFromEvent(event);

    if (!claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    if (!body.status) {
      return buildErrorResponse(400, 'Status is required');
    }

    // Validate status
    const validStatuses = Object.values(ClaimStatus);
    if (!validStatuses.includes(body.status)) {
      return buildErrorResponse(400, `Invalid status. Must be one of: ${validStatuses.join(', ')}`);
    }

    // Get existing claim
    const existingClaim = await getItem(process.env.CLAIMS_TABLE, { claimId });

    if (!existingClaim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    const timestamp = getTimestamp();

    // Create history entry
    const historyEntry = {
      status: body.status,
      timestamp,
      note: body.note || '',
      updatedBy: user ? user.email : 'system',
    };

    // Update claim
    const updatedClaim = await updateItem(
      process.env.CLAIMS_TABLE,
      { claimId },
      'SET #status = :status, updatedAt = :updatedAt, history = list_append(if_not_exists(history, :emptyList), :historyEntry)',
      {
        ':status': body.status,
        ':updatedAt': timestamp,
        ':historyEntry': [historyEntry],
        ':emptyList': [],
      },
      {
        '#status': 'status',
      }
    );

    // Publish event
    await publishEvent('ClaimStatusChanged', {
      claimId,
      claimantId: existingClaim.claimantId,
      oldStatus: existingClaim.status,
      newStatus: body.status,
      timestamp,
      updatedBy: user ? user.email : 'system',
    });

    console.log(`Claim ${claimId} status updated to ${body.status}`);

    return buildResponse(200, {
      message: 'Claim status updated successfully',
      claim: updatedClaim,
    });
  } catch (error) {
    console.error('Error updating claim status:', error);
    return buildErrorResponse(500, 'Failed to update claim status', error);
  }
};
