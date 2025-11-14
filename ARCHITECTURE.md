# Insurance Claims Application - Architecture Documentation

## Overview

This is a modern, serverless, event-driven life insurance claims processing web application built on AWS. The application supports the complete lifecycle of life insurance claims from submission through settlement, using a microservices architecture.

---

## Technology Stack

### Frontend
- **Framework**: React 18.x
- **Routing**: React Router v6
- **Authentication**: AWS Amplify v6
- **HTTP Client**: Axios
- **Styling**: CSS3 with custom components
- **Hosting**: Local development server (production: S3 + CloudFront)

### Backend
- **Runtime**: Node.js 18.x
- **Framework**: AWS Lambda (Serverless)
- **API**: AWS API Gateway (REST API)
- **Infrastructure as Code**: AWS SAM (Serverless Application Model)
- **Lambda Functions**: 10 functions (FNOL, Claims CRUD, Adjuster operations, Notifications, Payment Processing)

### Data Layer
- **Database**: Amazon DynamoDB (NoSQL)
  - Tables: Claims, Claimants, Adjusters
  - Global Secondary Indexes for optimized queries
- **Storage**: Amazon S3 (Document storage)
- **Streaming**: DynamoDB Streams

### Authentication & Authorization
- **Service**: Amazon Cognito
  - User Pools for authentication
  - User Groups: Claimants, Adjusters
  - JWT tokens for API authorization

### Event-Driven Architecture
- **Event Bus**: Amazon EventBridge
- **Notifications**: Amazon SNS
- **Event Types**: ClaimSubmitted, ClaimStatusChanged, ClaimAssigned, ClaimReviewed

### Monitoring & Logging
- **Logs**: Amazon CloudWatch Logs
- **Metrics**: CloudWatch Metrics
- **Tracing**: AWS X-Ray (optional)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND LAYER                              │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                        React Application                         │  │
│  │  ┌────────────┐  ┌────────────┐  ┌──────────────┐               │  │
│  │  │   Login    │  │  FNOL Form │  │  Claimant    │               │  │
│  │  │  Register  │  │            │  │  Dashboard   │               │  │
│  │  └────────────┘  └────────────┘  └──────────────┘               │  │
│  │  ┌────────────┐  ┌────────────┐  ┌──────────────┐               │  │
│  │  │  Adjuster  │  │   Claim    │  │  Navigation  │               │  │
│  │  │ Dashboard  │  │   Detail   │  │    Layout    │               │  │
│  │  └────────────┘  └────────────┘  └──────────────┘               │  │
│  │                                                                   │  │
│  │  ┌──────────────────────────────────────────────────────────┐   │  │
│  │  │              AWS Amplify (Auth & Config)                 │   │  │
│  │  │  • Cognito Authentication                                │   │  │
│  │  │  • Session Management                                    │   │  │
│  │  │  • JWT Token Handling                                    │   │  │
│  │  └──────────────────────────────────────────────────────────┘   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
└────────────────────────────────┬─────────────────────────────────────────┘
                                 │ HTTPS + JWT Token
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY LAYER                              │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    AWS API Gateway (REST)                        │  │
│  │  • CORS Configuration                                            │  │
│  │  • Cognito Authorizer (JWT Validation)                           │  │
│  │  • Request/Response Mapping                                      │  │
│  │  • Rate Limiting & Throttling                                    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                          │
└────────────────────────────────┬─────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          COMPUTE LAYER (Lambda)                          │
│                                                                          │
│  ┌───────────────┐  ┌──────────────┐  ┌───────────────┐                │
│  │  FNOL Lambda  │  │ Claims Lambda│  │ Adjuster      │                │
│  │               │  │              │  │ Lambda        │                │
│  │ • submitFNOL  │  │ • getClaims  │  │ • assignClaim │                │
│  │ • docUpload   │  │ • getClaimById│  │ • reviewClaim │                │
│  │ • S3 presign  │  │ • updateStatus│  │ • processPaymt│                │
│  │               │  │ • uploadDoc  │  │               │                │
│  └───────┬───────┘  └──────┬───────┘  └───────┬───────┘                │
│          │                 │                  │                         │
│          └─────────────────┴──────────────────┘                         │
│                            │                                            │
│  ┌─────────────────────────▼────────────────────────────┐              │
│  │          Common Layer (Shared Utilities)             │              │
│  │  • DynamoDB helpers (getItem, putItem, updateItem)   │              │
│  │  • EventBridge publisher                             │              │
│  │  • S3 operations                                     │              │
│  │  • Validators & utilities                            │              │
│  │  • Constants (ClaimStatus, etc.)                     │              │
│  └──────────────────────────────────────────────────────┘              │
│                                                                          │
└───────┬──────────────────────────────────────┬──────────────────────────┘
        │                                      │
        ▼                                      ▼
┌──────────────────────┐          ┌───────────────────────────────────────┐
│   DATA LAYER         │          │      EVENT-DRIVEN LAYER               │
│                      │          │                                       │
│  ┌────────────────┐  │          │  ┌─────────────────────────────────┐ │
│  │   DynamoDB     │  │          │  │   EventBridge Custom Bus        │ │
│  │                │  │          │  │   (ClaimsEventBus)              │ │
│  │ • Claims       │  │          │  │                                 │ │
│  │ • Claimants    │  │          │  │  Event Types:                   │ │
│  │ • Adjusters    │  │          │  │  • ClaimSubmitted               │ │
│  │                │  │          │  │  • ClaimStatusChanged           │ │
│  │  GSI:          │  │          │  │  • ClaimAssigned                │ │
│  │  • ClaimantIdx │  │          │  │  • ClaimReviewed                │ │
│  │  • StatusIdx   │  │          │  └────────────┬────────────────────┘ │
│  │  • EmailIdx    │  │          │               │                      │
│  │                │  │          │               ▼                      │
│  │  Streams:      │  │          │  ┌─────────────────────────────────┐ │
│  │  • Enabled     │──┼──────────┼─▶│  Notification Lambda            │ │
│  └────────────────┘  │          │  │  • processEvent                 │ │
│                      │          │  │  • streamProcessor              │ │
│  ┌────────────────┐  │          │  └────────────┬────────────────────┘ │
│  │   S3 Bucket    │  │          │               │                      │
│  │                │  │          │               ▼                      │
│  │ • Documents    │  │          │  ┌─────────────────────────────────┐ │
│  │ • Presigned    │  │          │  │      Amazon SNS                 │ │
│  │   URLs         │  │          │  │  • Email notifications          │ │
│  └────────────────┘  │          │  │  • SMS (future)                 │ │
│                      │          │  └─────────────────────────────────┘ │
│  ┌────────────────┐  │          │                                       │
│  │  Cognito       │  │          └───────────────────────────────────────┘
│  │  User Pool     │  │
│  │                │  │
│  │ • Users        │  │
│  │ • Groups       │  │
│  │   - Claimants  │  │
│  │   - Adjusters  │  │
│  └────────────────┘  │
│                      │
└──────────────────────┘
```

---

## Data Model

### Claims Table
```
Primary Key: claimId (String)

Attributes:
- claimId: String (UUID)
- claimantId: String
- policyNumber: String
- status: String (SUBMITTED, UNDER_REVIEW, APPROVED, DENIED, ADDITIONAL_INFO_REQUIRED,
                   PAYMENT_PROCESSED, SETTLED)
- deceasedInfo: Map
  - firstName, lastName
  - dateOfBirth, dateOfDeath
  - causeOfDeath, placeOfDeath
- relationshipToDeceased: String
- description: String
- documents: List<Map>
  - documentId: String (UUID)
  - fileName: String
  - fileSize: Number
  - contentType: String
  - category: String (DEATH_CERTIFICATE, POLICY_DOC, MEDICAL_RECORD, OTHER)
  - s3Key: String
  - uploadedAt: String
  - uploadedBy: String
- review: Map
  - reviewedBy: String (email)
  - reviewedAt: String (timestamp)
  - decision: String (APPROVE, DENY, REQUEST_INFO)
  - notes: String
  - approvedAmount: Number
- paymentInfo: Map (if payment processed)
  - amount: Number
  - processedAt: String
  - processedBy: String
  - paymentReference: String
  - paymentMethod: String (BANK_TRANSFER, CHECK, etc.)
  - accountNumber: String (masked)
- approvedAmount: Number (set when approved)
- history: List<Map>
  - status: String
  - timestamp: String
  - note: String
  - updatedBy: String
- submittedBy: String (email)
- submittedAt: String (ISO timestamp)
- updatedAt: String (ISO timestamp)

GSIs:
1. ClaimantIndex: claimantId (Hash), submittedAt (Range)
2. StatusIndex: status (Hash), submittedAt (Range)
```

### Claimants Table
```
Primary Key: claimantId (String)

Attributes:
- claimantId: String (UUID)
- email: String
- firstName, lastName: String
- phone: String
- dateOfBirth: String
- address: Map (street, city, state, zipCode)
- createdAt: String

GSIs:
1. EmailIndex: email (Hash)
```

### Adjusters Table
```
Primary Key: adjusterId (String)

Attributes:
- adjusterId: String (UUID)
- email: String
- firstName, lastName: String
- phone: String
- department: String
- assignedClaims: List<String>
- createdAt: String

GSIs:
1. EmailIndex: email (Hash)
```

---

## Application Flows

### 1. User Authentication Flow

```
┌────────┐         ┌─────────────┐         ┌──────────┐
│ User   │         │   React     │         │ Cognito  │
│        │         │   App       │         │          │
└───┬────┘         └──────┬──────┘         └────┬─────┘
    │                     │                     │
    │ 1. Enter email/pwd  │                     │
    ├────────────────────▶│                     │
    │                     │ 2. signIn()         │
    │                     ├────────────────────▶│
    │                     │                     │
    │                     │ 3. JWT Tokens       │
    │                     │◀────────────────────┤
    │                     │ (ID, Access, Refresh)
    │                     │                     │
    │                     │ 4. Get User Groups  │
    │                     │◀───────────────────▶│
    │                     │ (from JWT payload)  │
    │                     │                     │
    │ 5. Redirect to      │                     │
    │    Dashboard        │                     │
    │◀────────────────────┤                     │
    │                     │                     │
```

**Key Points:**
- Cognito returns JWT tokens (ID token, Access token, Refresh token)
- User groups (Claimants, Adjusters) are embedded in the Access token
- Frontend stores tokens and retrieves them for each API call
- API Gateway validates tokens using Cognito Authorizer

### 2. FNOL Submission Flow (with Document Upload)

```
┌─────────┐    ┌────────┐    ┌────────────┐    ┌──────────┐    ┌───────────┐    ┌──────┐
│Claimant │    │ React  │    │ API Gateway│    │  Lambda  │    │ DynamoDB  │    │  S3  │
└────┬────┘    └───┬────┘    └─────┬──────┘    └────┬─────┘    └─────┬─────┘    └──┬───┘
     │             │               │                │                │              │
     │ Fill form + │               │                │                │              │
     │ select files│               │                │                │              │
     ├────────────▶│               │                │                │              │
     │             │               │                │                │              │
     │ Submit      │               │                │                │              │
     ├────────────▶│               │                │                │              │
     │             │               │                │                │              │
     │             │ POST /fnol    │                │                │              │
     │             │ + JWT token   │                │                │              │
     │             │ + doc metadata│                │                │              │
     │             ├──────────────▶│                │                │              │
     │             │               │                │                │              │
     │             │               │ Validate JWT   │                │              │
     │             │               ├───────────┐    │                │              │
     │             │               │           │    │                │              │
     │             │               │◀──────────┘    │                │              │
     │             │               │                │                │              │
     │             │               │ Invoke         │                │              │
     │             │               ├───────────────▶│                │              │
     │             │               │                │                │              │
     │             │               │                │ Validate data  │              │
     │             │               │                ├──────────┐     │              │
     │             │               │                │          │     │              │
     │             │               │                │◀─────────┘     │              │
     │             │               │                │                │              │
     │             │               │                │ Generate S3    │              │
     │             │               │                │ presigned URLs │              │
     │             │               │                │                │              │
     │             │               │                │ Create claim   │              │
     │             │               │                │ + doc metadata │              │
     │             │               │                ├───────────────▶│              │
     │             │               │                │                │              │
     │             │               │                │ Create claimant│              │
     │             │               │                ├───────────────▶│              │
     │             │               │                │                │              │
     │             │               │                ▼                │              │
     │             │               │        ┌───────────────┐        │              │
     │             │               │        │  EventBridge  │        │              │
     │             │               │        │ ClaimSubmitted│        │              │
     │             │               │        └───────┬───────┘        │              │
     │             │               │                │                │              │
     │             │               │                ▼                │              │
     │             │               │        ┌───────────────┐        │              │
     │             │               │        │Notification   │        │              │
     │             │               │        │   Lambda      │        │              │
     │             │               │        └───────┬───────┘        │              │
     │             │               │                │                │              │
     │             │               │                ▼                │              │
     │             │               │        ┌───────────────┐        │              │
     │             │               │        │  Amazon SNS   │        │              │
     │             │               │        │  (Email sent) │        │              │
     │             │               │        └───────────────┘        │              │
     │             │               │                │                │              │
     │             │               │ Response       │                │              │
     │             │               │◀───────────────┤                │              │
     │             │               │ + claimId      │                │              │
     │             │               │ + uploadUrls   │                │              │
     │             │               │                │                │              │
     │             │ 201 Created   │                │                │              │
     │             │◀──────────────┤                │                │              │
     │             │               │                │                │              │
     │             │ Upload files  │                │                │              │
     │             │ to S3 using   │                │                │              │
     │             │ presigned URLs│                │                │              │
     │             ├───────────────┼────────────────┼────────────────┼─────────────▶│
     │             │               │                │                │              │
     │             │               │                │                │              │
     │ Success     │               │                │                │              │
     │ message +   │               │                │                │              │
     │ redirect    │               │                │                │              │
     │◀────────────┤               │                │                │              │
```

### 3. Adjuster Review Flow

```
┌─────────┐    ┌────────┐    ┌────────────┐    ┌──────────┐    ┌───────────┐
│Adjuster │    │ React  │    │ API Gateway│    │  Lambda  │    │ DynamoDB  │
└────┬────┘    └───┬────┘    └─────┬──────┘    └────┬─────┘    └─────┬─────┘
     │             │               │                │                │
     │ View claim  │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │             │ GET /claims/  │                │                │
     │             │     {id}      │                │                │
     │             ├──────────────▶│───────────────▶│───────────────▶│
     │             │               │                │                │
     │ Claim shown │               │                │                │
     │◀────────────┤◀──────────────┤◀───────────────┤◀───────────────┤
     │             │               │                │                │
     │ Click       │               │                │                │
     │ "Start      │               │                │                │
     │  Review"    │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │ Review Form │               │                │                │
     │ displayed   │               │                │                │
     │◀────────────┤               │                │                │
     │             │               │                │                │
     │ Select:     │               │                │                │
     │ • Decision  │               │                │                │
     │ • Amount    │               │                │                │
     │ • Notes     │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │ Submit      │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │             │ POST          │                │                │
     │             │ /adjusters/   │                │                │
     │             │   review      │                │                │
     │             ├──────────────▶│───────────────▶│                │
     │             │               │                │                │
     │             │               │                │ Validate       │
     │             │               │                │ decision       │
     │             │               │                ├──────────┐     │
     │             │               │                │          │     │
     │             │               │                │◀─────────┘     │
     │             │               │                │                │
     │             │               │                │ Update claim:  │
     │             │               │                │ • status       │
     │             │               │                │ • review obj   │
     │             │               │                │ • history      │
     │             │               │                ├───────────────▶│
     │             │               │                │                │
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │  EventBridge  │        │
     │             │               │        │               │        │
     │             │               │        │ ClaimReviewed │        │
     │             │               │        │     Event     │        │
     │             │               │        └───────┬───────┘        │
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │Notification   │        │
     │             │               │        │   Lambda      │        │
     │             │               │        └───────┬───────┘        │
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │  Amazon SNS   │        │
     │             │               │        │ (Claimant     │        │
     │             │               │        │  notified)    │        │
     │             │               │        └───────────────┘        │
     │             │               │                │                │
     │             │               │ Response       │                │
     │             │               │◀───────────────┤                │
     │             │               │                │                │
     │             │ 200 OK        │                │                │
     │             │◀──────────────┤                │                │
     │             │               │                │                │
     │             │ Refresh claim │                │                │
     │             ├──────────────▶│───────────────▶│───────────────▶│
     │             │               │                │                │
     │ Updated     │               │                │                │
     │ claim shown │               │                │                │
     │◀────────────┤◀──────────────┤◀───────────────┤◀───────────────┤
     │ (APPROVED)  │               │                │                │
```

### 4. Payment Processing Flow

```
┌─────────┐    ┌────────┐    ┌────────────┐    ┌──────────┐    ┌───────────┐
│Adjuster │    │ React  │    │ API Gateway│    │  Lambda  │    │ DynamoDB  │
└────┬────┘    └───┬────┘    └─────┬──────┘    └────┬─────┘    └─────┬─────┘
     │             │               │                │                │
     │ View        │               │                │                │
     │ APPROVED    │               │                │                │
     │ claim       │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │             │ GET /claims/  │                │                │
     │             │     {id}      │                │                │
     │             ├──────────────▶│───────────────▶│───────────────▶│
     │             │               │                │                │
     │ Claim shown │               │                │                │
     │ with "Process               │                │                │
     │ Payment" btn│               │                │                │
     │◀────────────┤◀──────────────┤◀───────────────┤◀───────────────┤
     │             │               │                │                │
     │ Click       │               │                │                │
     │ "Process    │               │                │                │
     │  Payment"   │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │ Confirm     │               │                │                │
     │ payment     │               │                │                │
     ├────────────▶│               │                │                │
     │             │               │                │                │
     │             │ POST          │                │                │
     │             │ /adjusters/   │                │                │
     │             │   payment     │                │                │
     │             ├──────────────▶│───────────────▶│                │
     │             │               │                │                │
     │             │               │                │ Validate:      │
     │             │               │                │ • Claim APPROVED
     │             │               │                │ • Has amount   │
     │             │               │                ├──────────┐     │
     │             │               │                │          │     │
     │             │               │                │◀─────────┘     │
     │             │               │                │                │
     │             │               │                │ Generate       │
     │             │               │                │ payment ref    │
     │             │               │                │                │
     │             │               │                │ Update claim:  │
     │             │               │                │ • status=      │
     │             │               │                │   PAYMENT_     │
     │             │               │                │   PROCESSED    │
     │             │               │                │ • paymentInfo  │
     │             │               │                │ • history      │
     │             │               │                ├───────────────▶│
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │  EventBridge  │        │
     │             │               │        │               │        │
     │             │               │        │ PaymentProc'd │        │
     │             │               │        │     Event     │        │
     │             │               │        └───────┬───────┘        │
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │Notification   │        │
     │             │               │        │   Lambda      │        │
     │             │               │        └───────┬───────┘        │
     │             │               │                │                │
     │             │               │                ▼                │
     │             │               │        ┌───────────────┐        │
     │             │               │        │  Amazon SNS   │        │
     │             │               │        │ (Claimant     │        │
     │             │               │        │  notified)    │        │
     │             │               │        └───────────────┘        │
     │             │               │                │                │
     │             │               │ Response       │                │
     │             │               │◀───────────────┤                │
     │             │               │ + payment ref  │                │
     │             │               │                │                │
     │             │ 200 OK        │                │                │
     │             │◀──────────────┤                │                │
     │             │               │                │                │
     │             │ Refresh claim │                │                │
     │             ├──────────────▶│───────────────▶│───────────────▶│
     │             │               │                │                │
     │ Updated     │               │                │                │
     │ claim shown │               │                │                │
     │ (PAYMENT_   │               │                │                │
     │  PROCESSED) │               │                │                │
     │◀────────────┤◀──────────────┤◀───────────────┤◀───────────────┤
```

### 5. Event-Driven Notification Flow

```
┌──────────┐    ┌──────────────┐    ┌─────────────┐    ┌──────────┐
│ DynamoDB │    │  DynamoDB    │    │ EventBridge │    │   SNS    │
│  Stream  │    │  Lambda      │    │             │    │          │
└────┬─────┘    └──────┬───────┘    └──────┬──────┘    └────┬─────┘
     │                 │                   │                │
     │ Stream record   │                   │                │
     │ (INSERT/MODIFY) │                   │                │
     ├────────────────▶│                   │                │
     │                 │                   │                │
     │                 │ Detect change     │                │
     │                 ├──────────┐        │                │
     │                 │          │        │                │
     │                 │◀─────────┘        │                │
     │                 │                   │                │
     │                 │ Publish event     │                │
     │                 ├──────────────────▶│                │
     │                 │                   │                │
     │                 │                   │ Rule matches   │
     │                 │                   ├──────────┐     │
     │                 │                   │          │     │
     │                 │                   │◀─────────┘     │
     │                 │                   │                │
     │                 │                   │ Trigger target │
     │                 │                   │ (Notification  │
     │                 │                   │  Lambda)       │
     │                 │                   ├───────────┐    │
     │                 │                   │           │    │
     │                 │                   │           ▼    │
     │                 │                   │    ┌──────────────────┐
     │                 │                   │    │ Notification     │
     │                 │                   │    │ Lambda           │
     │                 │                   │    │                  │
     │                 │                   │    │ • Fetch claimant │
     │                 │                   │    │ • Format message │
     │                 │                   │    │ • Publish to SNS │
     │                 │                   │    └────────┬─────────┘
     │                 │                   │             │
     │                 │                   │             │ Publish
     │                 │                   │             ├──────────▶│
     │                 │                   │             │           │
     │                 │                   │             │  Email    │
     │                 │                   │             │  sent     │
     │                 │                   │             │           │
```

---

## API Endpoints

### Authentication (Cognito)
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `POST /auth/logout` - User logout
- `POST /auth/refresh` - Refresh token

### FNOL
- `POST /fnol` - Submit First Notice of Loss
  - Auth: Required (Claimants)
  - Body: Claimant info, deceased info, policy details, documents metadata
  - Returns: claimId, uploadUrls (S3 presigned URLs for document upload)

### Claims
- `GET /claims` - Get all claims (filtered by user role)
  - Auth: Required
  - Query params: status, claimantId

- `GET /claims/{claimId}` - Get specific claim details
  - Auth: Required

- `PUT /claims/{claimId}/status` - Update claim status
  - Auth: Required (Adjusters)
  - Body: status, note

- `POST /claims/{claimId}/documents` - Upload document
  - Auth: Required
  - Body: file metadata, presigned URL request

### Adjuster Operations
- `POST /adjusters/assign` - Assign claim to adjuster
  - Auth: Required (Adjusters)
  - Body: claimId, adjusterId

- `POST /adjusters/review` - Review and decide on claim
  - Auth: Required (Adjusters)
  - Body: claimId, decision (APPROVE/DENY/REQUEST_INFO), notes, approvedAmount

- `POST /adjusters/payment` - Process payment for approved claim
  - Auth: Required (Adjusters)
  - Body: claimId, paymentMethod
  - Returns: paymentReference, amount, status

---

## Security Architecture

### Authentication & Authorization
1. **User Authentication**: Cognito User Pools with JWT tokens
2. **API Authorization**: API Gateway Cognito Authorizer validates JWT
3. **Role-Based Access**: Cognito Groups (Claimants, Adjusters)
4. **Token Lifecycle**:
   - ID Token: Used for authentication
   - Access Token: Used for authorization (contains groups)
   - Refresh Token: Used to obtain new tokens

### Data Security
- **Encryption at Rest**: DynamoDB and S3 use AWS managed encryption
- **Encryption in Transit**: HTTPS/TLS for all API calls
- **CORS**: Configured on API Gateway to allow specific origins
- **Presigned URLs**: S3 documents use time-limited presigned URLs

### Lambda Security
- **IAM Roles**: Least privilege principle
- **Environment Variables**: Secure configuration (no hardcoded secrets)
- **VPC**: Can be configured for database access (optional)

---

## Scalability & Performance

### Auto-Scaling
- **Lambda**: Auto-scales based on concurrent executions
- **DynamoDB**: PAY_PER_REQUEST billing mode (on-demand scaling)
- **API Gateway**: Handles 10,000 RPS by default

### Performance Optimizations
- **DynamoDB GSIs**: Optimized query patterns
- **Lambda Layers**: Shared code reduces cold starts
- **Connection Pooling**: Reused connections in Lambda
- **Caching**: CloudWatch can cache API responses (future)

### High Availability
- **Multi-AZ**: All AWS services are multi-AZ by default
- **Serverless**: No server management required
- **DynamoDB**: 99.99% availability SLA
- **Lambda**: Regional service with automatic failover

---

## Monitoring & Observability

### CloudWatch Logs
- Lambda function logs: `/aws/lambda/{function-name}`
- Log groups for each Lambda function
- Structured logging with JSON format

### CloudWatch Metrics
- Lambda: Invocations, Duration, Errors, Throttles
- DynamoDB: Read/Write capacity, Throttled requests
- API Gateway: Request count, Latency, 4xx/5xx errors

### EventBridge Monitoring
- Event delivery success/failure metrics
- Dead letter queue for failed events

### Alerts (Future)
- CloudWatch Alarms for error rates
- SNS notifications to operations team

---

## Deployment Architecture

### Infrastructure as Code
```yaml
AWS SAM Template (template.yaml)
├── Parameters (Environment: dev/staging/prod)
├── Globals (Function defaults)
├── Resources
│   ├── DynamoDB Tables (3)
│   ├── S3 Bucket
│   ├── SNS Topic
│   ├── EventBridge Event Bus
│   ├── Cognito User Pool & Client
│   ├── User Groups (2)
│   ├── Lambda Layer
│   ├── API Gateway
│   └── Lambda Functions (9)
└── Outputs (API endpoint, User Pool IDs, etc.)
```

### Deployment Process
```bash
# Build
sam build

# Deploy
sam deploy --guided

# Create test users
aws cognito-idp admin-create-user ...

# Start frontend
cd frontend && npm start
```

### Environment Variables (Frontend)
```
REACT_APP_API_ENDPOINT
REACT_APP_AWS_REGION
REACT_APP_USER_POOL_ID
REACT_APP_USER_POOL_CLIENT_ID
REACT_APP_DOCUMENTS_BUCKET
```

---

## Event Types & Payloads

### ClaimSubmitted
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimSubmitted",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "policyNumber": "string",
    "timestamp": "ISO-8601"
  }
}
```

### ClaimStatusChanged
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimStatusChanged",
  "detail": {
    "claimId": "uuid",
    "oldStatus": "SUBMITTED",
    "newStatus": "UNDER_REVIEW",
    "timestamp": "ISO-8601"
  }
}
```

### ClaimReviewed
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimReviewed",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "decision": "APPROVE|DENY|REQUEST_INFO",
    "newStatus": "APPROVED",
    "reviewedBy": "email",
    "timestamp": "ISO-8601"
  }
}
```

### PaymentProcessed
```json
{
  "source": "insurance.claims",
  "detail-type": "PaymentProcessed",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "amount": 50000,
    "paymentReference": "PAY-12345678-1699999999",
    "timestamp": "ISO-8601"
  }
}
```

---

## Status Workflow

```
SUBMITTED (Claim created with optional documents)
    │
    ├──▶ UNDER_REVIEW (when adjuster starts reviewing)
    │        │
    │        ├──▶ APPROVED (adjuster approves with amount)
    │        │        │
    │        │        └──▶ PAYMENT_PROCESSED (adjuster processes payment)
    │        │                 │
    │        │                 └──▶ SETTLED (final state - optional)
    │        │
    │        ├──▶ DENIED (adjuster denies claim)
    │        │
    │        └──▶ ADDITIONAL_INFO_REQUIRED (adjuster requests more info)
    │                 │
    │                 └──▶ SUBMITTED (claimant provides additional info)
    │
    └──▶ Direct transitions (based on business rules):
         • APPROVED (auto-approval scenarios)
         • DENIED (auto-denial scenarios)

Status Descriptions:
--------------------
• SUBMITTED: Initial state, claim and documents uploaded
• UNDER_REVIEW: Adjuster is actively reviewing the claim
• APPROVED: Claim approved by adjuster, awaiting payment
• DENIED: Claim rejected by adjuster
• ADDITIONAL_INFO_REQUIRED: More information needed from claimant
• PAYMENT_PROCESSED: Payment has been processed to claimant
• SETTLED: Claim fully settled and closed (final state)
```

---

## Features Implemented

### ✅ Core Features (Completed)
- [x] User authentication with Cognito (Claimants & Adjusters)
- [x] FNOL submission with complete claimant and deceased information
- [x] Document upload during claim submission (S3 presigned URLs)
- [x] Document metadata storage and display
- [x] Claim review workflow for adjusters
- [x] Multi-status support (7 statuses)
- [x] Payment processing for approved claims
- [x] Event-driven architecture with EventBridge
- [x] Real-time notifications via SNS
- [x] Claim history tracking
- [x] Role-based access control
- [x] Responsive React UI with status-specific styling

## Future Enhancements

### Phase 2 (Next Steps)
- [ ] Document download with presigned URLs
- [ ] Real-time notifications (WebSockets/SSE)
- [ ] Advanced search and filtering (ElasticSearch)
- [ ] Claim analytics dashboard with charts
- [ ] PDF claim report generation
- [ ] Bulk claim import functionality
- [ ] Email templates customization

### Phase 3 (Advanced Features)
- [ ] Automated fraud detection using ML
- [ ] Integration with payment gateways (Stripe, PayPal)
- [ ] Mobile app (React Native)
- [ ] Live chat support integration
- [ ] Comprehensive audit trail and compliance reporting
- [ ] Document OCR for automatic data extraction
- [ ] Multi-currency support

### Phase 4 (Enterprise Features)
- [ ] Multi-language support (i18n)
- [ ] Advanced workflow automation with business rules engine
- [ ] Integration with external data sources (credit bureaus, medical records)
- [ ] Blockchain for claim verification and immutability
- [ ] AI-powered claim assessment and risk scoring
- [ ] Predictive analytics for claim outcomes
- [ ] API marketplace for third-party integrations

---

## Development Guidelines

### Code Organization
```
insurance-claims-app/
├── backend/
│   ├── functions/          # Lambda function handlers
│   │   ├── fnol/
│   │   ├── claims/
│   │   ├── adjusters/
│   │   └── notifications/
│   └── layers/
│       └── common/         # Shared utilities
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/     # React components
│       ├── context/        # Auth context
│       ├── services/       # API client
│       └── config.js       # AWS config
├── infrastructure/
│   └── template.yaml       # SAM template
└── docs/
```

### Best Practices
1. **Error Handling**: Always use try-catch in Lambda functions
2. **Logging**: Use structured logging with context
3. **Validation**: Validate all inputs at API and Lambda level
4. **Testing**: Unit tests for utilities, integration tests for APIs
5. **Documentation**: Keep API docs and architecture docs updated

---

## Troubleshooting

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for detailed debugging guide.

Common issues:
- CORS errors → Check API Gateway CORS configuration
- 401 Unauthorized → Verify JWT token and Cognito config
- 500 errors → Check CloudWatch logs for Lambda errors
- DynamoDB throttling → Consider on-demand capacity mode

---

## Cost Estimation (Monthly)

### Low Volume (~1000 claims/month)
- Lambda: ~$5
- DynamoDB: ~$10
- API Gateway: ~$5
- S3: ~$2
- Cognito: ~$0 (first 50,000 MAU free)
- **Total: ~$25/month**

### Medium Volume (~10,000 claims/month)
- Lambda: ~$50
- DynamoDB: ~$100
- API Gateway: ~$50
- S3: ~$10
- Cognito: ~$50
- **Total: ~$260/month**

*Note: Costs vary based on actual usage and AWS region*

---

## Contact & Support

For questions or issues:
- GitHub Issues: [Report bugs or feature requests]
- Documentation: See README.md and TROUBLESHOOTING.md
- AWS Support: For infrastructure-related issues

---

**Last Updated**: 2025-11-14
**Version**: 1.1.0
**AWS Region**: us-east-1

## Changelog

### Version 1.1.0 (2025-11-14)
- ✅ Added document upload functionality with S3 presigned URLs
- ✅ Added payment processing workflow for approved claims
- ✅ Expanded claim status workflow (7 statuses total)
- ✅ Enhanced claim detail view with documents and payment information
- ✅ Added ProcessPaymentFunction Lambda
- ✅ Added PaymentProcessed event type
- ✅ Updated EventBridge rules to handle payment events
- ✅ Added status-specific UI styling and colors
- ✅ Enhanced data model with documents and paymentInfo attributes

### Version 1.0.0 (2025-11-14)
- Initial release with core features
- User authentication with Cognito
- FNOL submission
- Claims management
- Adjuster review workflow
- Event-driven notifications
- DynamoDB data persistence
- React frontend with routing
