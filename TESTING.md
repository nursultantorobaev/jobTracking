# Job Application Tracker - Testing Guide

## ✅ **Basic Extension Test**

### 1. Extension Loading
- [ ] Go to `chrome://extensions/`
- [ ] Enable Developer mode
- [ ] Click "Load unpacked"
- [ ] Select the jobTracking folder
- [ ] Verify "Job Application Tracker" appears in the list
- [ ] Check that it's enabled (toggle is ON)
- [ ] Look for extension icon in Chrome toolbar

### 2. Extension Popup Test
- [ ] Click the extension icon in Chrome toolbar
- [ ] Verify popup opens showing "Job Application Tracker"
- [ ] Check that "Settings" button is visible
- [ ] Click "Settings" to open options page

### 3. Options Page Test
- [ ] Options page should open in new tab
- [ ] Verify all form fields are present:
  - [ ] Integration Method (Apps Script/OAuth)
  - [ ] Apps Script URL field
  - [ ] Sheet Name field
  - [ ] Resume Version field
  - [ ] Enabled Domains checkboxes
- [ ] Try changing some settings and click "Save Settings"

## 🧪 **Scraper Testing**

### 4. Test with Mock Pages
- [ ] Open `test/test-page.html` in browser
- [ ] Click on "LinkedIn Confirmation" link
- [ ] Check browser console (F12) for any errors
- [ ] Verify page loads with job application confirmation content
- [ ] Repeat for other test links (Indeed, Glassdoor, etc.)

### 5. Test Data Extraction
For each test page, verify the extension can extract:
- [ ] Company name
- [ ] Job title/role
- [ ] Location
- [ ] Job URL
- [ ] Job ID (if present)

## 🔗 **Google Sheets Integration Test**

### 6. Apps Script Setup (Required for full testing)
- [ ] Go to [script.google.com](https://script.google.com)
- [ ] Create new project
- [ ] Copy code from `apps-script/Code.gs`
- [ ] Deploy as web app with "Anyone" access
- [ ] Copy the web app URL

### 7. Extension Configuration
- [ ] Open extension settings
- [ ] Paste Apps Script URL
- [ ] Click "Save Settings"
- [ ] Click "Test Connection" button
- [ ] Verify "Connection test successful!" message

### 8. End-to-End Test
- [ ] Go to a test confirmation page
- [ ] Extension should detect application
- [ ] Check for notification popup
- [ ] Verify data appears in Google Sheet
- [ ] Check extension popup shows the application

## 🐛 **Troubleshooting Tests**

### 9. Error Handling
- [ ] Test with invalid Apps Script URL
- [ ] Test with disabled domains
- [ ] Test on unsupported websites
- [ ] Check browser console for error messages

### 10. Deduplication Test
- [ ] Submit same application twice
- [ ] Verify second submission is skipped
- [ ] Check for "Already logged" notification

## 📊 **Expected Results**

### ✅ **Success Indicators**
- Extension loads without errors
- Popup shows recent applications
- Settings can be saved and loaded
- Test pages are detected as confirmation pages
- Data is extracted correctly
- Google Sheets integration works
- Notifications appear for successful logging

### ❌ **Failure Indicators**
- Extension fails to load
- Popup doesn't open
- Settings don't save
- No data extraction from test pages
- Google Sheets integration fails
- No notifications appear

## 🔧 **Debug Information**

If tests fail, check:
1. **Browser Console** (F12 → Console) for JavaScript errors
2. **Extension Console** (chrome://extensions/ → Details → Inspect views)
3. **Network Tab** (F12 → Network) for failed requests
4. **Apps Script Logs** (script.google.com → Executions)

## 📝 **Test Results Template**

```
Test Date: ___________
Chrome Version: ___________
Extension Version: 1.0.0

Basic Tests:
- Extension Loading: [ ] Pass [ ] Fail
- Popup Functionality: [ ] Pass [ ] Fail
- Settings Page: [ ] Pass [ ] Fail

Scraper Tests:
- LinkedIn: [ ] Pass [ ] Fail
- Indeed: [ ] Pass [ ] Fail
- Glassdoor: [ ] Pass [ ] Fail
- Greenhouse: [ ] Pass [ ] Fail
- Lever: [ ] Pass [ ] Fail
- Workday: [ ] Pass [ ] Fail

Integration Tests:
- Apps Script Setup: [ ] Pass [ ] Fail
- Data Logging: [ ] Pass [ ] Fail
- Notifications: [ ] Pass [ ] Fail

Overall Result: [ ] Pass [ ] Fail

Notes:
_________________________________
_________________________________
```


