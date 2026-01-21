// ==========================================
// GOOGLE APPS SCRIPT CODE FOR SOLAR LEAD FORM
// ==========================================

// --- CONFIGURATION ---
// 1. Enter your Google Chat Webhook URL here
const GOOGLE_CHAT_WEBHOOK_URL = "https://chat.googleapis.com/v1/spaces/AAQAyE8t48o/messages?key=AIzaSyDdI0hCZtE6vySjMm-WEfRq3CPzqKqqsHI&token=DwfV60pAw44rShXeMKISQyWaSpF87q2XG8RREAdjJKk"; 

// 2. The Folder ID where files will be saved
// Extracted from your link: https://drive.google.com/drive/folders/1shqnZyxk5IpA-2IWH6RU2uWxS5YzEwpU?usp=sharing
const FOLDER_ID = "1shqnZyxk5IpA-2IWH6RU2uWxS5YzEwpU";

// 3. Google Sheet ID for logging leads
// Create a new Google Sheet and paste its ID here (from the URL)
// Example: https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID_HERE/edit
const SHEET_ID = "1HAQCLhuD_3MCD-kZGl-5XOLaMzqH4PSYFzF7j1l9GME"; 

function doPost(e) {
  const lock = LockService.getScriptLock();
  // Wait for up to 30 seconds for other processes to finish.
  if (lock.tryLock(30000)) {
    try {
      // 1. Parse Data
      // We expect the data to be sent as a raw string body
      const data = JSON.parse(e.postData.contents);

      // 2. Get Folder
      let folder;
      try {
        folder = DriveApp.getFolderById(FOLDER_ID);
      } catch (err) {
        // Fallback if ID is wrong: create a new folder
        folder = DriveApp.createFolder("Solar Leads Uploads (Fallback)");
      }

      // 3. Process Files & Collect Links
      const discountLinks = [];
      const usageLinks = [];

      // Helper function to save file
      const saveFile = (fileData) => {
        try {
          const decoded = Utilities.base64Decode(fileData.base64);
          const blob = Utilities.newBlob(decoded, fileData.type, fileData.name);
          const file = folder.createFile(blob);

          // CRITICAL: Make file accessible so the link works in Chat
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

          return file.getUrl();
        } catch (err) {
          return "Error saving file: " + err.toString();
        }
      };

      // Save Discount Proofs
      if (data.discount_files && Array.isArray(data.discount_files)) {
        data.discount_files.forEach(f => {
          const link = saveFile(f);
          discountLinks.push(link);
        });
      }

      // Save Usage Files
      if (data.usage_files && Array.isArray(data.usage_files)) {
        data.usage_files.forEach(f => {
          const link = saveFile(f);
          usageLinks.push(link);
        });
      }

      // 4. Log to Google Sheet
      if (SHEET_ID) {
        try {
          const ss = SpreadsheetApp.openById(SHEET_ID);
          let sheet = ss.getSheetByName("Leads");

          // Create sheet with headers if it doesn't exist
          if (!sheet) {
            sheet = ss.insertSheet("Leads");
            sheet.appendRow([
              "Timestamp",
              "First Name",
              "Last Name", 
              "Phone",
              "Email",
              "Address",
              "Latitude",
              "Longitude",
              "Map Link",
              "Consultant Name",
              "Consultant Phone",
              "Consultant Email",
              "Utility Provider",
              "Rate Type",
              "Average Bill",
              "System Add-on",
              "System Removal",
              "Discount Type",
              "Proposal Notes",
              "Usage Files",
              "Discount Proofs"
            ]);
            // Bold the header row
            sheet.getRange(1, 1, 1, 21).setFontWeight("bold");
          }

          // Append new lead row
          const mapLink = data.address_lat ? 
            `https://maps.google.com/?q=${data.address_lat},${data.address_lng}` : "";

          sheet.appendRow([
            new Date().toISOString(),
            data.first_name || "",
            data.last_name || "",
            data.phone || "",
            data.email || "",
            data.address || "",
            data.address_lat || "",
            data.address_lng || "",
            mapLink,
            data.energy_consultant || "",
            data.consultant_phone || "",
            data.consultant_email || "",
            data.utility_provider || "",
            data.rate_type || "",
            data.average_bill || "",
            data.system_addon || "No",
            data.system_removal || "No",
            data.discount_type || "",
            data.proposal_notes || "",
            usageLinks.join("\n"),
            discountLinks.join("\n")
          ]);
        } catch (sheetErr) {
          Logger.log("Sheet Error: " + sheetErr.toString());
        }
      }

      // 5. Send Google Chat Notification
      if (GOOGLE_CHAT_WEBHOOK_URL) {
        let message = `*New Solar Lead Received*\n`;
        message += `--------------------------------\n`;
        message += `*Name:* ${data.first_name || ""} ${data.last_name || ""}\n`;
        message += `*Phone:* ${data.phone || ""}\n`;
        message += `*Email:* ${data.email || ""}\n`;
        message += `*Address:* ${data.address || ""}\n`;
        if (data.address_lat) {
           message += `*Map:* https://maps.google.com/?q=${data.address_lat},${data.address_lng}\n`;
        }
        message += `\n*Consultant Info:*\n`;
        message += `*Name:* ${data.energy_consultant || ""}\n`;
        message += `*Phone:* ${data.consultant_phone || ""}\n`;
        message += `*Email:* ${data.consultant_email || ""}\n`;

        message += `\n*Energy Profile:*\n`;
        message += `*Utility:* ${data.utility_provider || ""}\n`;
        message += `*Rate:* ${data.rate_type || ""}\n`;
        message += `*Avg Bill:* $${data.average_bill || ""}\n`;

        message += `\n*System Details:*\n`;
        message += `*Add-on:* ${data.system_addon || "No"}\n`;
        message += `*Removal:* ${data.system_removal || "No"}\n`;

        message += `\n*Files:*\n`;

        if (usageLinks.length > 0) {
          message += `📄 *Usage Files:*\n${usageLinks.map(link => "• " + link).join("\n")}\n`;
        } else {
          message += `📄 *Usage Files:* None\n`;
        }

        if (discountLinks.length > 0) {
          message += `\n💳 *Discount Proofs:*\n${discountLinks.map(link => "• " + link).join("\n")}\n`;
        } else {
          message += `\n💳 *Discount Proofs:* None\n`;
        }

        message += `\n*Notes:* ${data.proposal_notes || "None"}\n`;
        message += `--------------------------------\n`;

        const payload = JSON.stringify({ text: message });
        const options = {
          method: "post",
          contentType: "application/json",
          payload: payload,
          muteHttpExceptions: true
        };
        UrlFetchApp.fetch(GOOGLE_CHAT_WEBHOOK_URL, options);
      }

      // 6. Return JSON Success
      return ContentService
        .createTextOutput(JSON.stringify({ 
          status: "success", 
          usage_links: usageLinks, 
          discount_links: discountLinks 
        }))
        .setMimeType(ContentService.MimeType.JSON);

    } catch (e) {
      // Return Error
      return ContentService
        .createTextOutput(JSON.stringify({ status: "error", message: e.toString() }))
        .setMimeType(ContentService.MimeType.JSON);
    } finally {
      lock.releaseLock();
    }
  } else {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: "Timeout: Could not obtain lock." }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
