const {
  sendNotification,
  getItem,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to process EventBridge events and send notifications
 */
exports.handler = async (event) => {
  console.log('Process Event:', JSON.stringify(event, null, 2));

  try {
    const detail = event.detail;
    const detailType = event['detail-type'];

    // Get claimant information
    const claimant = await getItem(process.env.CLAIMANTS_TABLE, {
      claimantId: detail.claimantId,
    });

    if (!claimant) {
      console.warn('Claimant not found:', detail.claimantId);
      return;
    }

    // Process different event types
    let subject, message;

    switch (detailType) {
      case 'ClaimSubmitted':
        subject = 'Claim Submitted Successfully';
        message = `Dear ${claimant.firstName} ${claimant.lastName},

Your life insurance claim has been successfully submitted.

Claim ID: ${detail.claimId}
Policy Number: ${detail.policyNumber}
Submitted: ${new Date(detail.timestamp).toLocaleString()}

We will review your claim and contact you if additional information is needed. You can track your claim status at any time through our portal.

Thank you for your patience during this difficult time.

Best regards,
Insurance Claims Team`;
        break;

      case 'ClaimStatusChanged':
        subject = `Claim Status Update: ${detail.newStatus}`;
        message = `Dear ${claimant.firstName} ${claimant.lastName},

The status of your claim has been updated.

Claim ID: ${detail.claimId}
New Status: ${detail.newStatus}
Updated: ${new Date(detail.timestamp).toLocaleString()}

${getStatusMessage(detail.newStatus)}

You can view more details in your claims portal.

Best regards,
Insurance Claims Team`;
        break;

      case 'ClaimAssigned':
        subject = 'Claim Assigned to Adjuster';
        message = `Dear ${claimant.firstName} ${claimant.lastName},

Your claim has been assigned to an adjuster for review.

Claim ID: ${detail.claimId}
Assigned: ${new Date(detail.timestamp).toLocaleString()}

The adjuster will review your claim and may contact you if additional information is needed.

Best regards,
Insurance Claims Team`;
        break;

      case 'ClaimReviewed':
        subject = `Claim Review Complete: ${detail.decision}`;
        message = `Dear ${claimant.firstName} ${claimant.lastName},

Your claim has been reviewed by our adjuster.

Claim ID: ${detail.claimId}
Decision: ${detail.decision}
Reviewed: ${new Date(detail.timestamp).toLocaleString()}

${getDecisionMessage(detail.decision)}

Please log in to your portal for complete details.

Best regards,
Insurance Claims Team`;
        break;

      default:
        console.log('Unknown event type:', detailType);
        return;
    }

    // Send notification via SNS
    await sendNotification(subject, message);

    console.log('Notification sent successfully');
  } catch (error) {
    console.error('Error processing event:', error);
    // Don't throw - we don't want to fail the event processing
  }
};

/**
 * Get user-friendly message for status change
 */
function getStatusMessage(status) {
  switch (status) {
    case 'UNDER_REVIEW':
      return 'Your claim is currently under review by our team.';
    case 'ADDITIONAL_INFO_REQUIRED':
      return 'We need additional information to process your claim. Please check your portal for details.';
    case 'APPROVED':
      return 'Congratulations! Your claim has been approved.';
    case 'DENIED':
      return 'Unfortunately, your claim has been denied. Please see the details in your portal.';
    case 'SETTLED':
      return 'Your claim has been settled and payment has been processed.';
    default:
      return 'Your claim status has been updated.';
  }
}

/**
 * Get user-friendly message for review decision
 */
function getDecisionMessage(decision) {
  switch (decision) {
    case 'APPROVE':
      return 'Your claim has been approved and will proceed to settlement.';
    case 'DENY':
      return 'Your claim has been denied. You will receive a detailed explanation of the decision.';
    case 'REQUEST_INFO':
      return 'Additional information is required to process your claim. Please provide the requested documents.';
    default:
      return '';
  }
}
