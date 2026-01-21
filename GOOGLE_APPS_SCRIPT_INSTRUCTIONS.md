# Google Drive Upload Backend (Google Apps Script)

Since this is a frontend-only application, we need a secure way to handle file uploads to your Google Drive. We will use a free **Google Apps Script** to act as your backend.

## Step 1: Create the Script
1. Go to [script.google.com](https://script.google.com/home).
2. Click **"New Project"**.
3. Clear the default code and paste the code below.

```javascript
// --- CONFIGURATION ---
const GOOGLE_CHAT_WEBHOOK_URL = "YOUR_GOOGLE_CHAT_WEBHOOK_URL_HERE"; 
const FOLDER_NAME = "Solar Leads Uploads"; // Name of folder to create/use in Drive

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    const data = JSON.parse(e.postData.contents);
    
    // 1. Get or Create Folder
    const folders = DriveApp.getFoldersByName(FOLDER_NAME);
    let folder;
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(FOLDER_NAME);
    }

    // 2. Process Files
    const discountLinks = [];
    const usageLinks = [];

    // Save Discount Proofs
    if (data.discount_files && data.discount_files.length > 0) {
      data.discount_files.forEach(fileData => {
        const decoded = Utilities.base64Decode(fileData.base64);
        const blob = Utilities.newBlob(decoded, fileData.type, fileData.name);
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // Optional: Make public
        discountLinks.push(file.getUrl());
      });
    }

    // Save Usage Files
    if (data.usage_files && data.usage_files.length > 0) {
      data.usage_files.forEach(fileData => {
        const decoded = Utilities.base64Decode(fileData.base64);
        const blob = Utilities.newBlob(decoded, fileData.type, fileData.name);
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // Optional: Make public
        usageLinks.push(file.getUrl());
      });
    }

    // 3. Send to Google Chat
    if (GOOGLE_CHAT_WEBHOOK_URL) {
      let message = `*New Solar Lead Received*\n`;
      message += `--------------------------------\n`;
      message += `*Name:* ${data.first_name} ${data.last_name}\n`;
      message += `*Phone:* ${data.phone}\n`;
      message += `*Email:* ${data.email}\n`;
      message += `*Address:* ${data.address}\n`;
      if (data.address_lat) {
         message += `*Map:* https://maps.google.com/?q=${data.address_lat},${data.address_lng}\n`;
      }
      message += `*Consultant:* ${data.energy_consultant}\n`;
      message += `*Utility:* ${data.utility_provider} (${data.rate_type})\n`;
      message += `*Avg Bill:* $${data.average_bill}\n`;
      
      if (usageLinks.length > 0) {
        message += `\n📄 *Usage Files:*\n${usageLinks.map(link => "• " + link).join("\n")}\n`;
      } else {
        message += `\n📄 *Usage Files:* None\n`;
      }

      if (discountLinks.length > 0) {
        message += `\n💳 *Discount Proofs:*\n${discountLinks.map(link => "• " + link).join("\n")}\n`;
      } else {
        message += `\n💳 *Discount Proofs:* None\n`;
      }

      message += `--------------------------------\n`;

      const payload = JSON.stringify({ text: message });
      const options = {
        method: "post",
        contentType: "application/json",
        payload: payload
      };
      UrlFetchApp.fetch(GOOGLE_CHAT_WEBHOOK_URL, options);
    }

    // 4. Return Success
    return ContentService
      .createTextOutput(JSON.stringify({ result: "success", usageLinks, discountLinks }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (e) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: "error", error: e.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
```

## Step 2: Deploy
1. Click **Deploy** > **New deployment**.
2. Select type: **Web app**.
3. Description: "Solar Form Backend".
4. Execute as: **Me** (your email).
5. Who has access: **Anyone** (This is critical for the form to work without login).
6. Click **Deploy**.
7. Copy the **Web App URL** (starts with `https://script.google.com/macros/s/...`).

## Step 3: Connect to Frontend
1. Open `client/src/pages/lead-form.tsx`.
2. Find the `GOOGLE_SCRIPT_URL` variable.
3. Replace the placeholder with your new Web App URL.
