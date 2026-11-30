# Employee REST API — Test Cases

**Base URL:** `http://localhost:5002`  
**API Version:** 1.0.0 (OAS 3.0)  
**Description:** Test cases for employee CRUD operations, authentication token issuance, and file upload.

---

## Authentication Methods Supported

| Method | Header / Field | Value |
|---|---|---|
| Basic Auth | `Authorization` | `Basic base64(username:password)` |
| API Key | `x-api-key` | `demo-api-key-12345` |
| Bearer (JWT) | `Authorization` | `Bearer <access_token>` |
| OAuth2 | `Authorization` | `Bearer <access_token>` (from /oauth/token) |

---

## 1. POST /api/auth/login — Issue JWT Bearer Token

### TC-AUTH-001: Successful login with valid credentials

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/auth/login` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "username": "admin", "password": "admin" }` |
| **Expected Status** | 200 |
| **Expected Response** | `{ "token_type": "Bearer", "access_token": "<string>", "expires_in": "1h" }` |
| **Assertions** | Status = 200; `token_type` = `"Bearer"`; `access_token` is non-empty string; `expires_in` = `"1h"` |

---

### TC-AUTH-002: Login with wrong password

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/auth/login` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "username": "admin", "password": "wrongpassword" }` |
| **Expected Status** | 401 |
| **Expected Response** | `{ "error": "unauthorized", "message": "Invalid username or password" }` |
| **Assertions** | Status = 401; `error` = `"unauthorized"`; `message` contains `"Invalid username or password"` |

---

### TC-AUTH-003: Login with wrong username

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/auth/login` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "username": "unknownuser", "password": "admin" }` |
| **Expected Status** | 401 |
| **Expected Response** | `{ "error": "unauthorized", "message": "Invalid username or password" }` |
| **Assertions** | Status = 401; `error` = `"unauthorized"` |

---

### TC-AUTH-004: Login with missing password field

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/auth/login` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "username": "admin" }` |
| **Expected Status** | 400 / 401 |
| **Assertions** | Status is 4xx; response contains error details |

---

### TC-AUTH-005: Login with empty request body

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/auth/login` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{}` |
| **Expected Status** | 400 / 401 |
| **Assertions** | Status is 4xx; response contains error message |

---

## 2. POST /oauth/token — Issue OAuth2 Client Credentials Token

### TC-OAUTH-001: Successful OAuth2 token with valid client credentials

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/oauth/token` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "grant_type": "client_credentials", "client_id": "demo-client", "client_secret": "demo-secret" }` |
| **Expected Status** | 200 |
| **Expected Response** | `{ "token_type": "Bearer", "access_token": "<string>", "expires_in": 3600 }` |
| **Assertions** | Status = 200; `token_type` = `"Bearer"`; `access_token` is non-empty string; `expires_in` = `3600` |

---

### TC-OAUTH-002: OAuth2 token with invalid client_secret

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/oauth/token` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "grant_type": "client_credentials", "client_id": "demo-client", "client_secret": "wrong-secret" }` |
| **Expected Status** | 401 |
| **Expected Response** | `{ "error": "unauthorized", "message": "Invalid username or password" }` |
| **Assertions** | Status = 401; `error` = `"unauthorized"` |

---

### TC-OAUTH-003: OAuth2 token with unsupported grant_type

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/oauth/token` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "grant_type": "password", "client_id": "demo-client", "client_secret": "demo-secret" }` |
| **Expected Status** | 400 |
| **Expected Response** | `{ "error": "...", "message": "Unsupported grant type" }` |
| **Assertions** | Status = 400; response contains unsupported grant type message |

---

### TC-OAUTH-004: OAuth2 token with invalid client_id

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/oauth/token` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "grant_type": "client_credentials", "client_id": "invalid-client", "client_secret": "demo-secret" }` |
| **Expected Status** | 401 |
| **Assertions** | Status = 401; response contains credentials error |

---

## 3. GET /api/members — List All Members

### TC-MEM-LIST-001: Get all members without filter (Basic Auth)

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Query Params** | _(none)_ |
| **Expected Status** | 200 |
| **Expected Response** | `[ { "id": 1, "name": "John Smith", "gender": "Male" }, ... ]` |
| **Assertions** | Status = 200; response is an array; each item has `id`, `name`, `gender` fields |

---

### TC-MEM-LIST-002: Get all members without filter (API Key)

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members` |
| **Headers** | `x-api-key: demo-api-key-12345` |
| **Query Params** | _(none)_ |
| **Expected Status** | 200 |
| **Assertions** | Status = 200; response is a non-empty array |

---

### TC-MEM-LIST-003: Get all members without filter (Bearer Token)

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Bearer <access_token from TC-AUTH-001>` |
| **Query Params** | _(none)_ |
| **Expected Status** | 200 |
| **Assertions** | Status = 200; response is a non-empty array |

---

### TC-MEM-LIST-004: Filter members by gender=male

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members?gender=male` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Query Params** | `gender=male` |
| **Expected Status** | 200 |
| **Assertions** | Status = 200; all returned members have `gender` = `"male"` (case-insensitive) |

---

### TC-MEM-LIST-005: Filter members by gender=female

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members?gender=female` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Query Params** | `gender=female` |
| **Expected Status** | 200 |
| **Assertions** | Status = 200; all returned members have `gender` = `"female"` (case-insensitive) |

---

### TC-MEM-LIST-006: Filter by gender with no matching members

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members?gender=other` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Query Params** | `gender=other` |
| **Expected Status** | 404 |
| **Expected Response** | `{ "message": "No member matched gender filter" }` |
| **Assertions** | Status = 404; response contains no-match message |

---

### TC-MEM-LIST-007: Get members without authentication

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members` |
| **Headers** | _(none)_ |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

## 4. POST /api/members — Create Member

### TC-MEM-CREATE-001: Create a member with valid data

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Request Body** | `{ "name": "John Doe", "gender": "male" }` |
| **Expected Status** | 201 |
| **Expected Response** | `{ "id": <number>, "name": "John Doe", "gender": "male" }` |
| **Assertions** | Status = 201; response `id` is a positive integer; `name` matches; `gender` matches |

---

### TC-MEM-CREATE-002: Create a female member

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Request Body** | `{ "name": "Jane Doe", "gender": "female" }` |
| **Expected Status** | 201 |
| **Assertions** | Status = 201; `id` is a positive integer; `name` = `"Jane Doe"`; `gender` = `"female"` |

---

### TC-MEM-CREATE-003: Create member with missing name field

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Request Body** | `{ "gender": "male" }` |
| **Expected Status** | 400 |
| **Expected Response** | `{ "error": "...", "message": "Validation error" }` |
| **Assertions** | Status = 400; response contains validation error |

---

### TC-MEM-CREATE-004: Create member with missing gender field

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Request Body** | `{ "name": "Alex" }` |
| **Expected Status** | 400 |
| **Assertions** | Status = 400; response contains validation error |

---

### TC-MEM-CREATE-005: Create member with empty body

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Request Body** | `{}` |
| **Expected Status** | 400 |
| **Assertions** | Status = 400; response contains validation error |

---

### TC-MEM-CREATE-006: Create member without authentication

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/members` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "name": "John Doe", "gender": "male" }` |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

## 5. GET /api/members/{id} — Get Member by ID

### TC-MEM-GET-001: Get existing member by valid id

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Path Param** | `id = 1` |
| **Expected Status** | 200 |
| **Expected Response** | `[ { "id": 1, "name": "John Smith", "gender": "Male" } ]` |
| **Assertions** | Status = 200; response `id` = 1; `name` and `gender` are present |

---

### TC-MEM-GET-002: Get member by non-existent id

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members/9999` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Path Param** | `id = 9999` |
| **Expected Status** | 404 |
| **Expected Response** | `{ "message": "Member not found" }` |
| **Assertions** | Status = 404; response contains member not found message |

---

### TC-MEM-GET-003: Get member with invalid id type (non-numeric)

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members/abc` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Path Param** | `id = "abc"` |
| **Expected Status** | 400 / 404 |
| **Assertions** | Status is 4xx; response contains error |

---

### TC-MEM-GET-004: Get member without authentication

| Field | Value |
|---|---|
| **Method** | GET |
| **Endpoint** | `/api/members/1` |
| **Headers** | _(none)_ |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

## 6. PUT /api/members/{id} — Update Member by ID

### TC-MEM-UPDATE-001: Update member name and gender with valid data

| Field | Value |
|---|---|
| **Method** | PUT |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Path Param** | `id = 1` |
| **Request Body** | `{ "name": "Updated Name", "gender": "female" }` |
| **Expected Status** | 200 |
| **Expected Response** | `{ "msg": "<string>", "member": { "id": 1, "name": "Updated Name", "gender": "female" } }` |
| **Assertions** | Status = 200; `member.name` = `"Updated Name"`; `member.gender` = `"female"`; `member.id` = 1 |

---

### TC-MEM-UPDATE-002: Update member with partial data (name only)

| Field | Value |
|---|---|
| **Method** | PUT |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Path Param** | `id = 1` |
| **Request Body** | `{ "name": "New Name" }` |
| **Expected Status** | 200 / 400 |
| **Assertions** | If 200: `member.name` is updated. If 400: validation error returned |

---

### TC-MEM-UPDATE-003: Update member with non-existent id

| Field | Value |
|---|---|
| **Method** | PUT |
| **Endpoint** | `/api/members/9999` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Path Param** | `id = 9999` |
| **Request Body** | `{ "name": "Ghost", "gender": "male" }` |
| **Expected Status** | 404 |
| **Expected Response** | `{ "message": "Member not found" }` |
| **Assertions** | Status = 404; response contains member not found message |

---

### TC-MEM-UPDATE-004: Update member with empty body

| Field | Value |
|---|---|
| **Method** | PUT |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: application/json` |
| **Path Param** | `id = 1` |
| **Request Body** | `{}` |
| **Expected Status** | 400 |
| **Assertions** | Status = 400; response contains validation error |

---

### TC-MEM-UPDATE-005: Update member without authentication

| Field | Value |
|---|---|
| **Method** | PUT |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Content-Type: application/json` |
| **Request Body** | `{ "name": "Updated", "gender": "male" }` |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

## 7. DELETE /api/members/{id} — Delete Member by ID

### TC-MEM-DELETE-001: Delete an existing member

| Field | Value |
|---|---|
| **Method** | DELETE |
| **Endpoint** | `/api/members/1` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Path Param** | `id = 1` |
| **Expected Status** | 200 |
| **Expected Response** | `{ "msg": "<string>", "members": [ ... ] }` |
| **Assertions** | Status = 200; `msg` is present; `members` array does not contain deleted member id |

---

### TC-MEM-DELETE-002: Delete member with non-existent id

| Field | Value |
|---|---|
| **Method** | DELETE |
| **Endpoint** | `/api/members/9999` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Path Param** | `id = 9999` |
| **Expected Status** | 404 |
| **Expected Response** | `{ "message": "Member not found" }` |
| **Assertions** | Status = 404; response contains member not found message |

---

### TC-MEM-DELETE-003: Delete member without authentication

| Field | Value |
|---|---|
| **Method** | DELETE |
| **Endpoint** | `/api/members/1` |
| **Headers** | _(none)_ |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

### TC-MEM-DELETE-004: Delete already-deleted member (double delete)

| Field | Value |
|---|---|
| **Method** | DELETE |
| **Endpoint** | `/api/members/<recently deleted id>` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=` |
| **Pre-condition** | Member was successfully deleted in TC-MEM-DELETE-001 |
| **Expected Status** | 404 |
| **Assertions** | Status = 404; member no longer exists |

---

## 8. POST /api/upload — Upload Image File

### TC-UPLOAD-001: Upload a valid image file (PNG)

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/upload` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: multipart/form-data` |
| **Form Field** | `file` = `<valid PNG image binary>` |
| **Expected Status** | 201 |
| **Expected Response** | `{ "success": true, "message": "File uploaded successfully!", "url": "http://localhost:5002/fileuploads/<filename>" }` |
| **Assertions** | Status = 201; `success` = `true`; `url` is a valid HTTP URL containing uploaded filename |

---

### TC-UPLOAD-002: Upload a valid image file (JPG)

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/upload` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: multipart/form-data` |
| **Form Field** | `file` = `<valid JPG image binary>` |
| **Expected Status** | 201 |
| **Assertions** | Status = 201; `success` = `true`; `url` is returned |

---

### TC-UPLOAD-003: Upload a file with invalid type (e.g., .txt)

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/upload` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: multipart/form-data` |
| **Form Field** | `file` = `<text file binary>` |
| **Expected Status** | 400 |
| **Expected Response** | `{ "error": "...", "message": "Invalid file type or size" }` |
| **Assertions** | Status = 400; response contains invalid file type message |

---

### TC-UPLOAD-004: Upload without attaching a file

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/upload` |
| **Headers** | `Authorization: Basic YWRtaW46YWRtaW4=`, `Content-Type: multipart/form-data` |
| **Form Field** | _(none)_ |
| **Expected Status** | 400 |
| **Assertions** | Status = 400; response contains error about missing file |

---

### TC-UPLOAD-005: Upload without authentication

| Field | Value |
|---|---|
| **Method** | POST |
| **Endpoint** | `/api/upload` |
| **Headers** | `Content-Type: multipart/form-data` |
| **Form Field** | `file` = `<valid PNG image binary>` |
| **Expected Status** | 401 / 403 |
| **Assertions** | Status is 4xx; response contains unauthorized/forbidden error |

---

## End-to-End Flow Test Cases

### TC-E2E-001: Login → Create Member → Get Member → Update Member → Delete Member

| Step | Action | Expected Result |
|---|---|---|
| 1 | POST `/api/auth/login` with valid credentials | 200; receive `access_token` |
| 2 | POST `/api/members` with Bearer token from step 1 | 201; receive new member with `id` |
| 3 | GET `/api/members/{id}` using `id` from step 2 | 200; returned member matches created data |
| 4 | PUT `/api/members/{id}` with updated name/gender | 200; `member` reflects updated values |
| 5 | DELETE `/api/members/{id}` | 200; member no longer in list |
| 6 | GET `/api/members/{id}` again | 404; member not found |

---

### TC-E2E-002: OAuth2 Token → Upload File → List Members

| Step | Action | Expected Result |
|---|---|---|
| 1 | POST `/oauth/token` with valid client credentials | 200; receive `access_token` |
| 2 | POST `/api/upload` with Bearer token from step 1 | 201; receive file URL |
| 3 | GET `/api/members` with Bearer token from step 1 | 200; receive member list |

---

## Test Data Summary

| Data Key | Value |
|---|---|
| Valid username | `admin` |
| Valid password | `admin` |
| API Key | `demo-api-key-12345` |
| OAuth2 client_id | `demo-client` |
| OAuth2 client_secret | `demo-secret` |
| OAuth2 grant_type | `client_credentials` |
| Sample member name | `John Doe` |
| Sample member gender | `male` / `female` |
| Sample image file | `orangehrm-logo.png` (available under `files/`) |
