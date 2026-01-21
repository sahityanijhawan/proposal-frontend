/**
 * GOOGLE APPS SCRIPT BACKEND CODE
 * 
 * Instructions:
 * 1. Create a new Google Apps Script project at https://script.google.com/
 * 2. Paste this code into the Code.gs file.
 * 3. Save the project.
 * 4. Deploy as a Web App:
 *    - Click "Deploy" > "New deployment"
 *    - Select type: "Web app"
 *    - Execute as: "Me"
 *    - Who has access: "Anyone" (to allow your form to post to it)
 * 5. Copy the Web App URL and paste it into your frontend form configuration.
 */

function doPost(e) {
  try {
    // 1. Parse all form fields
    // Note: e.parameter contains simple fields, e.postData.contents might be needed for complex payloads
    // But for multipart/form-data, we access the parameters directly
    
    var params = e.parameter;
    
    var firstName = params.first_name;
    var lastName = params.last_name;
    var phone = params.phone;
    var email = params.email;
    var address = params.address;
    var addressLat = params.address_lat;
    var addressLng = params.address_lng;
    var energyConsultant = params.energy_consultant;
    var utilityProvider = params.utility_provider;
    var rateType = params.rate_type;
    var averageBill = params.average_bill;
    var systemAddon = params.system_addon;
    var systemRemoval = params.system_removal;
    var usageInfo = params.usage_info;
    var discountType = params.discount_type;
    var proposalNotes = params.proposal_notes;
    
    // 2. Build email body
    var subject = "New Solar Proposal Form Submission";
    var body = "New Proposal Submission:\n\n" +
      "First Name: " + firstName + "\n" +
      "Last Name: " + lastName + "\n" +
      "Phone: " + phone + "\n" +
      "Email: " + email + "\n" +
      "Address: " + address + "\n" +
      "Latitude: " + addressLat + "\n" +
      "Longitude: " + addressLng + "\n" +
      "Energy Consultant: " + energyConsultant + "\n" +
      "Utility Provider: " + utilityProvider + "\n" +
      "Rate Type: " + rateType + "\n" +
      "Average Bill (Verbally Agreed): " + averageBill + "\n" +
      "System Add-on?: " + systemAddon + "\n" +
      "System Removal?: " + systemRemoval + "\n" +
      "Usage Info: " + usageInfo + "\n" +
      "Discount Type: " + discountType + "\n" +
      "Proposal Notes: " + proposalNotes + "\n";

    // 3. Prepare email options
    var adminEmail = "Deepakv@lytegen.com"; // Updated Recipient Email
    var emailOptions = {
      to: adminEmail,
      subject: subject,
      body: body,
      attachments: []
    };

    // 4. Handle File Uploads (Discount Proof & Usage Info)
    
    // Helper function to handle file attachment
    function handleAttachment(fileParam, attachmentsArray) {
      if (fileParam) {
        // Assuming standard behavior where file input is a Blob:
        if (typeof fileParam !== 'string') {
           attachmentsArray.push(fileParam);
        }
      }
    }

    // Handle Discount Proof
    if (discountType && discountType !== "" && e.parameter.discount_proof) {
      handleAttachment(e.parameter.discount_proof, emailOptions.attachments);
    }

    // Handle Usage Info
    if (e.parameter.usage_info) {
      handleAttachment(e.parameter.usage_info, emailOptions.attachments);
    }

    // 5. Send Email
    MailApp.sendEmail(emailOptions);

    // 6. Return "OK"
    return ContentService.createTextOutput("OK").setMimeType(ContentService.MimeType.TEXT);

  } catch (error) {
    // Log error and return error message
    Logger.log(error);
    return ContentService.createTextOutput("Error: " + error.toString()).setMimeType(ContentService.MimeType.TEXT);
  }
}
