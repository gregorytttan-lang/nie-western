// NIE Western sales sheet. Rows are accepted only from the signed-in staff tablet.
var NIE_STAFF_EMAIL = "staff@niewestern.local";
var NIE_FIREBASE_WEB_KEY = "AIzaSyBrHuYcjnClmxjzA2RITIVuJQ-LwCCC47E"; // public web key from the till page

function nieStaffCheck_(idToken) {
  if (!idToken) return "no sign-in token sent";
  var res = UrlFetchApp.fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + NIE_FIREBASE_WEB_KEY, {
      method: "post", contentType: "application/json",
      headers: { Referer: "https://gregorytttan-lang.github.io/" },
      payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true
    });
  var body = {};
  try { body = JSON.parse(res.getContentText()); } catch (x) {}
  if (res.getResponseCode() !== 200) {
    return "login check failed (" + res.getResponseCode() + " " + ((body.error && body.error.message) || "") + ")";
  }
  var users = body.users || [];
  if (users.length !== 1) return "no such account";
  if (users[0].email !== NIE_STAFF_EMAIL) return "wrong account";
  return "";
}

// Run once from the editor. Must log "OK: fake login refused".
function authorizeLoginCheck() {
  Logger.log(nieStaffCheck_("not-a-real-token") === "" ? "UNEXPECTED: fake login accepted" : "OK: fake login refused");
}

function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const data = JSON.parse(e.postData.contents);

  const why = nieStaffCheck_(data.idToken);
  if (why) {
    return ContentService.createTextOutput(JSON.stringify({ status: "unauthorized", message: why }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (data.type === "daily") {
    let sheet = ss.getSheetByName("Daily Sales");
    if (!sheet) {
      sheet = ss.insertSheet("Daily Sales");
      sheet.appendRow(["Date","Total Revenue","PayNow","Cash","Orders","Dine In","Takeaway","Float","Payouts","Cash in Box","Top 1","Top 2","Top 3","Top 4","Top 5"]);
    }
    sheet.appendRow([data.date,data.totalRevenue,data.paynow,data.cash,data.orders,data.dineIn,data.takeAway,data.float,data.payoutTotal,data.cashInBox,data.top1,data.top2,data.top3,data.top4,data.top5]);
  }

  if (data.type === "payout") {
    let sheet = ss.getSheetByName("Payouts");
    if (!sheet) {
      sheet = ss.insertSheet("Payouts");
      sheet.appendRow(["Date","Supplier","Item","Amount","Notes"]);
    }
    sheet.appendRow([data.date,data.supplier,data.item,data.amount,data.notes]);
  }

  return ContentService.createTextOutput("OK");
}
