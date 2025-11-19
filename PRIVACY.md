# Privacy Policy

## Data Collection and Usage

### Photos Uploaded
- **Purpose**: Photos are uploaded solely for the purpose of generating 3D avatars
- **Storage**: Photos are stored securely in AWS S3 with encryption at rest
- **Retention**: Photos are retained only as long as necessary for avatar generation
- **Deletion**: Users can request deletion of their photos and associated data at any time

### Generated Avatars
- **Purpose**: 3D avatar models (GLB files) are generated from uploaded photos
- **Storage**: Avatar files are stored in AWS S3 with private access
- **Access**: Avatars are accessible only via signed URLs with expiration
- **Deletion**: Users can delete their avatars through the application interface

### Command Logs
- **Purpose**: Voice and text commands are logged for debugging and improvement
- **Data**: Includes command text, parsed actions, and results
- **Storage**: Stored in PostgreSQL database
- **Retention**: Logs are retained for 90 days, then automatically deleted

### User Account Information
- **Email**: Used for authentication and account management
- **Password**: Stored as encrypted hash (bcrypt)
- **No sharing**: User data is never shared with third parties

## Third-Party Services

### Avatar Generation (Ready Player Me)
- Photos are sent to Ready Player Me API for avatar generation
- Please review Ready Player Me's privacy policy: https://readyplayer.me/privacy

### Motion Generation (DeepMotion)
- Avatar data may be sent to DeepMotion API for animation generation
- Please review DeepMotion's privacy policy: https://www.deepmotion.com/privacy

### Speech-to-Text (OpenAI Whisper)
- Audio recordings are sent to OpenAI for transcription
- Audio is not stored by OpenAI after processing
- Please review OpenAI's privacy policy: https://openai.com/policies/privacy-policy

### LLM (OpenAI GPT)
- Command text is sent to OpenAI for parsing
- Data is not used for training OpenAI models
- Please review OpenAI's privacy policy: https://openai.com/policies/privacy-policy

## Data Security

- **Encryption**: All data in transit uses HTTPS/TLS
- **Storage**: S3 files are encrypted at rest (AES-256)
- **Access Control**: Files are stored with private ACL, accessible only via signed URLs
- **Authentication**: JWT tokens with secure expiration
- **Rate Limiting**: API endpoints are rate-limited to prevent abuse

## User Rights

### Right to Access
- Users can access their account data through the application
- Admin dashboard provides access to avatar and command logs

### Right to Deletion
- Users can delete their account and all associated data
- Photos and avatars can be deleted individually
- Deletion requests are processed within 48 hours

### Right to Data Portability
- Users can export their avatar data (GLB files)
- Command logs can be exported in JSON format

## Cookies and Tracking

- **Session Cookies**: Used for authentication only
- **No Tracking**: We do not use tracking cookies or analytics
- **Local Storage**: Used only for storing authentication tokens

## Children's Privacy

- This service is not intended for users under 13 years of age
- We do not knowingly collect data from children
- If you believe we have collected data from a child, please contact us immediately

## Changes to Privacy Policy

- We may update this privacy policy from time to time
- Users will be notified of significant changes via email
- Continued use of the service constitutes acceptance of the updated policy

## Contact

For privacy concerns or data deletion requests, please contact:
- Email: privacy@danceavatar.com
- Or use the contact form in the application

## Compliance

- **GDPR**: Compliant with EU General Data Protection Regulation
- **CCPA**: Compliant with California Consumer Privacy Act
- **Data Processing**: All data processing is done in accordance with applicable laws

## Data Breach Notification

In the event of a data breach:
- Affected users will be notified within 72 hours
- Relevant authorities will be notified as required by law
- Steps will be taken to mitigate the breach and prevent future occurrences

---

Last updated: January 2024

