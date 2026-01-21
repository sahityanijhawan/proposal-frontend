# Solar Proposal Lead Form System - Technical Documentation

## 1. Project Overview

A comprehensive solar proposal lead capture system that collects customer information, verifies addresses via Google Maps, handles file uploads, and distributes lead data to multiple platforms simultaneously.

**Key Features:**
- Google Maps address autocomplete with draggable pin verification
- Multi-file upload support (utility bills, discount proofs)
- Parallel submission to 4+ endpoints
- Google Chat notifications
- Google Sheets logging
- Google Drive file storage
- GoHighLevel CRM integration
- PHP fallback for static hosting

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                         │
│  - Lead Form (client/src/pages/lead-form.tsx)                   │
│  - Leads List (client/src/pages/leads-list.tsx)                 │
│  - Google Maps Integration                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ (On Submit - Parallel)
┌─────────────────────────────────────────────────────────────────┐
│                    SUBMISSION TARGETS                            │
├─────────────────────────────────────────────────────────────────┤
│ 1. Node/Express API (/api/leads) → PostgreSQL Database          │
│ 2. PHP Backend (submit-lead.php) → JSON file + file uploads     │
│ 3. Google Apps Script → Drive + Sheets + Chat                    │
│ 4. GoHighLevel Webhook → CRM                                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. API Endpoints

### Node.js/Express Backend (server/routes.ts)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| POST | `/api/leads` | Create new lead | FormData (multipart) |
| GET | `/api/leads` | Get all leads | - |
| GET | `/api/leads/:id` | Get single lead | - |

**POST /api/leads - FormData Fields:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| first_name | string | Yes | Customer first name |
| last_name | string | Yes | Customer last name |
| phone | string | Yes | Phone (XXX)-XXX-XXXX |
| email | string | Yes | Email address |
| address | string | Yes | Full address |
| address_lat | string | Yes | Latitude from map |
| address_lng | string | Yes | Longitude from map |
| energy_consultant | string | Yes | Consultant name |
| consultant_phone | string | Yes | Consultant phone |
| consultant_email | string | Yes | Consultant email |
| utility_provider | string | Yes | PGE, SCE, SDGE, etc. |
| rate_type | string | Yes | CARE, FERA, NON-CARE, etc. |
| average_bill | string | Yes | Monthly bill amount |
| system_addon | string | No | "Yes" or "No" |
| system_removal | string | No | "Yes" or "No" |
| discount_type | string | No | none, senior, veteran, etc. |
| proposal_notes | string | No | Additional notes |
| discount_proof | File[] | No | Discount proof files |
| usage_info | File[] | No | Utility bill files |

### PHP Backend (submit-lead.php)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/submit-lead.php` | Save lead to JSON + upload files |

- Saves to `leads.json` file
- Uploads files to `/uploads/` directory

### View Leads (view-leads.php)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/view-leads.php` | Admin dashboard (password: admin123) |

---

## 4. Data Flow

### Lead Submission Flow:

```
User Fills Form
       │
       ▼
Form Validation (Zod Schema)
       │
       ▼
Prepare FormData (text + files)
       │
       ▼ (PARALLEL - Fire and Forget)
┌──────┴──────┬──────────────┬─────────────────┐
│             │              │                 │
▼             ▼              ▼                 ▼
Node API    PHP API    Google Script    GoHighLevel
   │           │              │                 │
   ▼           ▼              ▼                 ▼
PostgreSQL  JSON File    Drive/Sheets      CRM
                              │
                              ▼
                         Google Chat
                         Notification
```

### File Handling:

1. **Node.js**: Files saved to `/uploads/` via multer
2. **PHP**: Files saved to `/uploads/` directory
3. **Google Apps Script**: Files converted to Base64, uploaded to Google Drive

---

## 5. External Integrations

### 5.1 Google Apps Script (GOOGLE_APPS_SCRIPT_FULL_CODE.gs)

**Purpose:** Handle file uploads to Drive, log to Sheets, send Chat notifications

**Configuration Constants:**
```javascript
const GOOGLE_CHAT_WEBHOOK_URL = "https://chat.googleapis.com/v1/spaces/...";
const FOLDER_ID = "1shqnZyxk5IpA-2IWH6RU2uWxS5YzEwpU";
const SHEET_ID = "1HAQCLhuD_3MCD-kZGl-5XOLaMzqH4PSYFzF7j1l9GME";
```

**Deployed URL (in lead-form.tsx):**
```javascript
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxW5YIwICpVpYAmcWtJ3DUp9thJMxbGibB9T2Vu3Y10SPOvIvyVT4dMFhQr8tzraw7e/exec";
```

**What it does:**
1. Receives JSON payload with Base64-encoded files
2. Creates files in Google Drive folder
3. Appends row to "Leads" sheet in Google Sheets
4. Sends formatted message to Google Chat

### 5.2 GoHighLevel Webhook

**URL (in lead-form.tsx):**
```javascript
const GHL_WEBHOOK_URL = "https://services.leadconnectorhq.com/hooks/5Q5IFAnmLTXYl8sJl4QA/webhook-trigger/c295e275-537f-42f6-9c29-0882953325ee";
```

**Payload:** URL-encoded form data (no files, just metadata)

### 5.3 Google Maps API

**API Key location:** `client/index.html`
```html
<script src="https://maps.googleapis.com/maps/api/js?key=YOUR_API_KEY&libraries=places"></script>
```

**Features used:**
- Places Autocomplete (address search)
- Geocoding (lat/lng lookup)
- Maps JavaScript API (map display)
- Draggable Marker (pin adjustment)

---

## 6. Database Schema

**File:** `shared/schema.ts`

```typescript
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  first_name: text("first_name").notNull(),
  last_name: text("last_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  address: text("address").notNull(),
  address_lat: text("address_lat"),
  address_lng: text("address_lng"),
  energy_consultant: text("energy_consultant").notNull(),
  consultant_phone: text("consultant_phone").notNull(),
  consultant_email: text("consultant_email").notNull(),
  utility_provider: text("utility_provider").notNull(),
  rate_type: text("rate_type").notNull(),
  average_bill: text("average_bill").notNull(),
  system_addon: text("system_addon"),
  system_removal: text("system_removal"),
  discount_type: text("discount_type"),
  proposal_notes: text("proposal_notes"),
  discount_proof_paths: text("discount_proof_paths"),
  usage_info_paths: text("usage_info_paths"),
  created_at: timestamp("created_at").defaultNow(),
});
```

---

## 7. Key Files

| File | Purpose |
|------|---------|
| `client/src/pages/lead-form.tsx` | Main form component with all submission logic |
| `client/src/pages/leads-list.tsx` | Admin view of all leads |
| `server/routes.ts` | Express API routes |
| `server/storage.ts` | Database operations (CRUD) |
| `server/db.ts` | Database connection (Drizzle + Neon) |
| `shared/schema.ts` | Database schema + Zod validation |
| `GOOGLE_APPS_SCRIPT_FULL_CODE.gs` | Google Apps Script code |
| `client/public/submit-lead.php` | PHP backend for Hostinger |
| `client/public/view-leads.php` | PHP admin dashboard |

---

## 8. Configuration Points

### URLs to Update:

| Location | Variable | Purpose |
|----------|----------|---------|
| lead-form.tsx:390 | `GOOGLE_SCRIPT_URL` | Google Apps Script deployment URL |
| lead-form.tsx:355 | `GHL_WEBHOOK_URL` | GoHighLevel webhook |
| GOOGLE_APPS_SCRIPT.gs:7 | `GOOGLE_CHAT_WEBHOOK_URL` | Google Chat notification |
| GOOGLE_APPS_SCRIPT.gs:11 | `FOLDER_ID` | Google Drive folder ID |
| GOOGLE_APPS_SCRIPT.gs:16 | `SHEET_ID` | Google Sheets ID |
| client/index.html | Google Maps API key | Maps functionality |

### Environment Variables:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string |

---

## 9. Deployment Options

### Option A: Replit (Full Stack)

- Uses Node.js + Express backend
- PostgreSQL database included
- Run with `npm run dev`
- Publish via Replit Deployments

### Option B: Hostinger (Static + PHP)

1. Build: `npm run build`
2. Upload contents of `dist/public/` to `public_html`
3. Also upload `submit-lead.php` and `view-leads.php`
4. Create empty `leads.json` file with `[]`
5. Create `/uploads/` directory with write permissions
6. Deploy Google Apps Script separately

**Hostinger Package:** `solar_lead_form_hostinger_v2.zip`

---

## 10. Testing Checklist

- [ ] Form validation works (required fields)
- [ ] Google Maps address autocomplete works
- [ ] Pin is draggable and updates coordinates
- [ ] Files can be uploaded
- [ ] Lead appears in Google Sheet
- [ ] Notification received in Google Chat
- [ ] Files appear in Google Drive folder
- [ ] GoHighLevel receives lead data
- [ ] PHP backend saves to leads.json (Hostinger)
- [ ] view-leads.php shows all leads (Hostinger)

---

## 11. Troubleshooting

### Google Sheet not receiving data:
1. Check Apps Script Executions for errors
2. Verify SHEET_ID is correct
3. Redeploy script with "New version"
4. Check browser console for "Sent to Google Apps Script" message

### Slow form submission:
- All submissions are now fire-and-forget (parallel)
- Success shows immediately, data saves in background

### Database connection errors:
- This is normal in development if Neon DB is sleeping
- Data still goes to Google Sheet/PHP/GoHighLevel

---

*Last Updated: January 2026*
