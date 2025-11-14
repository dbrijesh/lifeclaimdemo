const {
  publishEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to process DynamoDB streams and publish events
 * This enables real-time updates based on database changes
 */
exports.handler = async (event) => {
  console.log('DynamoDB Stream Event:', JSON.stringify(event, null, 2));

  try {
    for (const record of event.Records) {
      // Only process INSERT and MODIFY events
      if (record.eventName !== 'INSERT' && record.eventName !== 'MODIFY') {
        continue;
      }

      const newImage = record.dynamodb.NewImage;
      const oldImage = record.dynamodb.OldImage;

      // Convert DynamoDB format to regular object
      const newClaim = unmarshall(newImage);
      const oldClaim = oldImage ? unmarshall(oldImage) : null;

      // For new claims (INSERT)
      if (record.eventName === 'INSERT') {
        await publishEvent('ClaimCreated', {
          claimId: newClaim.claimId,
          claimantId: newClaim.claimantId,
          status: newClaim.status,
          timestamp: newClaim.submittedAt,
        });
      }

      // For modified claims (MODIFY)
      if (record.eventName === 'MODIFY') {
        // Check if status changed
        if (oldClaim && newClaim.status !== oldClaim.status) {
          await publishEvent('ClaimStatusChanged', {
            claimId: newClaim.claimId,
            claimantId: newClaim.claimantId,
            oldStatus: oldClaim.status,
            newStatus: newClaim.status,
            timestamp: newClaim.updatedAt,
          });
        }

        // Check if documents were added
        if (newClaim.documents && oldClaim.documents) {
          if (newClaim.documents.length > oldClaim.documents.length) {
            await publishEvent('DocumentAdded', {
              claimId: newClaim.claimId,
              claimantId: newClaim.claimantId,
              documentCount: newClaim.documents.length,
              timestamp: newClaim.updatedAt,
            });
          }
        }
      }
    }

    console.log('Stream processing complete');
  } catch (error) {
    console.error('Error processing stream:', error);
    throw error;
  }
};

/**
 * Convert DynamoDB format to regular JavaScript object
 */
function unmarshall(data) {
  if (!data) return null;

  const result = {};

  for (const [key, value] of Object.entries(data)) {
    if (value.S !== undefined) {
      result[key] = value.S;
    } else if (value.N !== undefined) {
      result[key] = Number(value.N);
    } else if (value.BOOL !== undefined) {
      result[key] = value.BOOL;
    } else if (value.M !== undefined) {
      result[key] = unmarshall(value.M);
    } else if (value.L !== undefined) {
      result[key] = value.L.map(item => {
        if (item.M) return unmarshall(item.M);
        if (item.S) return item.S;
        if (item.N) return Number(item.N);
        return item;
      });
    } else if (value.NULL !== undefined) {
      result[key] = null;
    }
  }

  return result;
}
