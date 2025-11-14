# Architecture Documentation

## Overview

This application implements a modern, serverless, event-driven architecture for processing life insurance claims. It follows microservices principles with each service responsible for specific business capabilities.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Frontend (React SPA)                        │
│                    CloudFront + S3 Static Hosting                    │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Amazon Cognito                               │
│                   (Authentication & Authorization)                   │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             │ JWT Tokens
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Amazon API Gateway (REST)                       │
│                     (API Endpoints + CORS + Auth)                    │
└─────┬───────────────┬───────────────┬──────────────┬────────────────┘
      │               │               │              │
      │ /fnol         │ /claims       │ /adjusters   │
      ▼               ▼               ▼              ▼
┌──────────┐    ┌──────────┐    ┌──────────┐   ┌──────────┐
│  FNOL    │    │  Claims  │    │Adjusters │   │Documents │
│ Lambda   │    │  Lambda  │    │ Lambda   │   │  Lambda  │
└────┬─────┘    └────┬─────┘    └────┬─────┘   └────┬─────┘
     │               │               │              │
     │               ├───────────────┼──────────────┤
     │               │               │              │
     ▼               ▼               ▼              ▼
┌─────────────────────────────────────────────────────────┐
│                    Amazon DynamoDB                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │
│  │  Claims  │  │Claimants │  │Adjusters │             │
│  │  Table   │  │  Table   │  │  Table   │             │
│  └──────────┘  └──────────┘  └──────────┘             │
└──────────┬──────────────────────────────────────────────┘
           │
           │ DynamoDB Streams
           ▼
┌────────────────────────────┐
│   Stream Processor Lambda  │
└────────────┬───────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────┐
│                  Amazon EventBridge                      │
│           (Event Bus for Claim Events)                   │
└────────────┬────────────────────────────────────────────┘
             │
             ├─────────────────┐
             │                 │
             ▼                 ▼
┌────────────────────┐  ┌──────────────────┐
│  Notification      │  │  Other Event     │
│  Lambda            │  │  Consumers       │
└────────┬───────────┘  └──────────────────┘
         │
         ▼
┌────────────────────┐
│   Amazon SNS       │
│  (Notifications)   │
└────────────────────┘
         │
         ▼
    Email/SMS to Users

┌─────────────────────────────────────────────────────────┐
│                      Amazon S3                           │
│              (Document Storage)                          │
└─────────────────────────────────────────────────────────┘
```

## Component Details

### Frontend Layer

**Technology**: React 18 with React Router

**Responsibilities**:
- User interface for claimants and adjusters
- Authentication flow using AWS Amplify
- Form validation and submission
- Real-time status updates

**Key Features**:
- Responsive design
- Role-based views (Claimant vs Adjuster)
- Document upload interface
- Claims tracking dashboard

### Authentication Layer

**Service**: Amazon Cognito

**Features**:
- User registration and login
- User groups (Claimants, Adjusters)
- JWT token generation
- Password policies and MFA support

**User Pools**:
- Email-based authentication
- Custom attributes for user roles
- Group-based access control

### API Layer

**Service**: Amazon API Gateway (REST)

**Configuration**:
- Cognito authorizer for protected endpoints
- CORS enabled for web access
- Request/response transformation
- Throttling and rate limiting

**Endpoints**:
- `/fnol` - First Notice of Loss submission
- `/claims` - Claim management
- `/adjusters` - Adjuster operations
- `/claims/{id}/documents` - Document management

### Compute Layer

**Service**: AWS Lambda (Node.js 18)

**Functions**:

1. **FNOL Functions**
   - `SubmitFNOL` - Process new claim submissions
   - Validates input, creates claim and claimant records
   - Publishes ClaimSubmitted event

2. **Claims Functions**
   - `GetClaims` - List and filter claims
   - `GetClaimById` - Retrieve claim details
   - `UpdateClaimStatus` - Change claim status
   - `UploadDocument` - Generate S3 presigned URLs

3. **Adjuster Functions**
   - `AssignClaim` - Assign claims to adjusters
   - `ReviewClaim` - Approve/deny/request info

4. **Notification Functions**
   - `ProcessClaimEvent` - Handle events and send notifications
   - `StreamProcessor` - Process DynamoDB streams

**Shared Layer**:
- Common utilities and dependencies
- DynamoDB operations
- Event publishing helpers
- Response builders

### Data Layer

**Service**: Amazon DynamoDB

**Tables**:

1. **Claims Table**
   - Primary Key: `claimId`
   - GSI: `ClaimantIndex` (claimantId, submittedAt)
   - GSI: `StatusIndex` (status, submittedAt)
   - Streams enabled for real-time processing

2. **Claimants Table**
   - Primary Key: `claimantId`
   - GSI: `EmailIndex` (email)

3. **Adjusters Table**
   - Primary Key: `adjusterId`
   - GSI: `EmailIndex` (email)

**Access Patterns**:
- Get claim by ID (single item)
- List claims by claimant (GSI query)
- List claims by status (GSI query)
- Get claimant by email (GSI query)

### Event-Driven Architecture

**Service**: Amazon EventBridge

**Event Bus**: `ClaimsEventBus`

**Events Published**:
- `ClaimSubmitted` - New claim created
- `ClaimStatusChanged` - Status updated
- `ClaimAssigned` - Assigned to adjuster
- `ClaimReviewed` - Review completed
- `DocumentAdded` - New document uploaded

**Event Consumers**:
- Notification service
- Analytics (future)
- Audit logging (future)
- External integrations (future)

### Storage Layer

**Service**: Amazon S3

**Buckets**:
- `DocumentsBucket` - Claim-related documents
  - Death certificates
  - Medical records
  - Policy documents
  - Supporting documents

**Access Method**:
- Presigned URLs for secure upload/download
- Private bucket with IAM role access
- Lifecycle policies for archival

### Notification Layer

**Service**: Amazon SNS

**Topics**:
- `ClaimsNotifications` - All claim-related notifications

**Notification Types**:
- Claim submitted confirmation
- Status change alerts
- Adjuster assignment
- Approval/denial notifications

## Data Flow

### Claim Submission Flow

```
1. User fills FNOL form in React app
2. React app calls POST /fnol with JWT token
3. API Gateway validates token via Cognito
4. SubmitFNOL Lambda executes
5. Lambda validates data
6. Lambda creates Claimant record (if new)
7. Lambda creates Claim record in DynamoDB
8. Lambda publishes ClaimSubmitted event to EventBridge
9. ProcessClaimEvent Lambda triggered by EventBridge
10. Notification sent via SNS to claimant
11. Response returned to user with claim ID
```

### Claim Review Flow

```
1. Adjuster views claim in dashboard
2. Adjuster makes decision (approve/deny/request info)
3. React app calls POST /adjusters/review
4. ReviewClaim Lambda executes
5. Lambda updates claim with review decision
6. Lambda updates claim status
7. Lambda publishes ClaimReviewed event
8. DynamoDB stream triggers StreamProcessor
9. StreamProcessor publishes ClaimStatusChanged event
10. ProcessClaimEvent sends notification to claimant
11. Adjuster sees updated claim in dashboard
```

### Document Upload Flow

```
1. User selects document in React app
2. React app calls POST /claims/{id}/documents
3. UploadDocument Lambda generates presigned S3 URL
4. Lambda adds document metadata to claim
5. Presigned URL returned to React app
6. React app uploads file directly to S3 using presigned URL
7. Upload completes without Lambda involvement
```

## Security Architecture

### Authentication & Authorization

- **Cognito User Pools** for user authentication
- **JWT tokens** for API authorization
- **IAM roles** for Lambda execution
- **Resource-based policies** for S3 access

### Data Protection

- **Encryption at rest**: DynamoDB and S3 use AWS managed keys
- **Encryption in transit**: HTTPS/TLS for all communications
- **Presigned URLs**: Time-limited access to S3 objects
- **Private subnets**: Lambda functions in VPC (optional)

### Access Control

- **Cognito groups**: Role-based access (Claimants vs Adjusters)
- **API Gateway authorizer**: Token validation
- **IAM policies**: Least privilege for Lambda functions
- **S3 bucket policies**: Private buckets with role access

## Scalability

### Auto-Scaling Components

- **Lambda**: Automatic scaling to thousands of concurrent executions
- **DynamoDB**: On-demand billing mode, automatic scaling
- **API Gateway**: Handles millions of requests
- **S3**: Unlimited storage capacity

### Performance Optimization

- **DynamoDB GSIs**: Efficient query patterns
- **Lambda layers**: Shared code reduces cold starts
- **EventBridge**: Asynchronous event processing
- **CloudFront**: CDN for frontend assets

## Monitoring & Observability

### CloudWatch Integration

- **Lambda logs**: Structured logging for all functions
- **Metrics**: Invocations, errors, duration
- **Alarms**: Error rate thresholds
- **Dashboards**: System health overview

### X-Ray Tracing

- **Distributed tracing**: Track requests across services
- **Performance insights**: Identify bottlenecks
- **Service maps**: Visualize architecture

## Disaster Recovery

### Backup Strategy

- **DynamoDB**: Point-in-time recovery enabled
- **S3**: Versioning enabled for documents
- **CloudFormation**: Infrastructure as code for redeployment

### High Availability

- **Multi-AZ**: All services automatically replicated
- **Regional**: Deploy to multiple regions for DR
- **Stateless**: Lambda functions can be replaced instantly

## Cost Optimization

### Pay-per-use Services

- Lambda charged per invocation and duration
- DynamoDB on-demand billing
- API Gateway per request pricing
- S3 storage and transfer costs

### Cost Controls

- **Lambda memory tuning**: Right-size for performance/cost
- **DynamoDB capacity**: On-demand for variable loads
- **S3 lifecycle policies**: Move old documents to cheaper storage
- **CloudWatch logs retention**: Configure appropriate retention

## Future Enhancements

1. **Advanced Analytics**: Add Amazon QuickSight for reporting
2. **ML Integration**: Use SageMaker for fraud detection
3. **Workflow Automation**: Step Functions for complex processes
4. **Real-time Chat**: AppSync for adjuster-claimant communication
5. **Document Analysis**: Textract for automatic document processing
6. **Search**: OpenSearch for advanced claim search
7. **Caching**: ElastiCache for frequently accessed data
8. **API Versioning**: Support multiple API versions
