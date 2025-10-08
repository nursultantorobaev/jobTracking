/**
 * Google Apps Script for Job Application Tracker
 * 
 * This script receives job application data from the Chrome extension
 * and appends it to a Google Sheet.
 * 
 * Setup Instructions:
 * 1. Create a new Google Apps Script project
 * 2. Replace the default code with this script
 * 3. Create a new Google Sheet or use an existing one
 * 4. Update the SPREADSHEET_ID and SHEET_NAME constants below
 * 5. Deploy as a web app with "Anyone" access
 * 6. Copy the web app URL to the Chrome extension settings
 */

// Configuration - Update these values
const SPREADSHEET_ID = '13_-wFkVd8REbZgTUhjgwcoQo1NwIejmt47N7QQ62Eec'; // Your Google Sheets ID
const SHEET_NAME = 'Job Applications'; // Name of the sheet tab

// Headers for the spreadsheet
const HEADERS = [
  'Applied Date',
  'Company',
  'Role',
  'Location',
  'Source',
  'ATS',
  'Job URL',
  'Job ID',
  'Status',
  'Notes',
  'Resume Version',
  'Unique Key'
];

/**
 * Handle GET requests (when accessing the URL directly)
 */
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({
      success: false,
      error: 'This endpoint only accepts POST requests. Use the Chrome extension to send job application data.'
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Main function to handle POST requests from the Chrome extension
 */
function doPost(e) {
  try {
    // Parse the request data
    const data = JSON.parse(e.postData.contents);
    
    // Validate required fields
    if (!data.company || !data.role) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Missing required fields: company and role are required'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Get or create the spreadsheet
    const spreadsheet = getOrCreateSpreadsheet();
    const sheet = getOrCreateSheet(spreadsheet);
    
    // Check for duplicates
    if (isDuplicate(sheet, data.uniqueKey)) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Duplicate application detected'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Prepare the row data
    const rowData = [
      data.appliedDate || new Date().toISOString(),
      data.company,
      data.role,
      data.location || '',
      data.source || '',
      data.ats || '',
      data.jobUrl || '',
      data.jobId || '',
      data.status || 'Applied',
      data.notes || '',
      data.resumeVersion || '',
      data.uniqueKey || ''
    ];
    
    // Append the row to the sheet
    sheet.appendRow(rowData);
    
    // Log the successful addition
    console.log('Application logged:', data);
    
    // Return success response
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Application logged successfully'
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('Error processing application:', error);
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        error: 'Internal server error: ' + error.toString()
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Get or create the spreadsheet
 */
function getOrCreateSpreadsheet() {
  try {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  } catch (error) {
    // If spreadsheet doesn't exist, create a new one
    const newSpreadsheet = SpreadsheetApp.create('Job Applications Tracker');
    console.log('Created new spreadsheet:', newSpreadsheet.getId());
    return newSpreadsheet;
  }
}

/**
 * Get or create the sheet with headers
 */
function getOrCreateSheet(spreadsheet) {
  let sheet;
  
  try {
    sheet = spreadsheet.getSheetByName(SHEET_NAME);
  } catch (error) {
    // Sheet doesn't exist, create it
    sheet = spreadsheet.insertSheet(SHEET_NAME);
  }
  
  // Check if headers exist
  const range = sheet.getRange(1, 1, 1, HEADERS.length);
  const existingHeaders = range.getValues()[0];
  
  // If headers don't match or don't exist, set them
  if (existingHeaders.length === 0 || !arraysEqual(existingHeaders, HEADERS)) {
    range.setValues([HEADERS]);
    
    // Format headers
    range.setFontWeight('bold');
    range.setBackground('#f0f0f0');
    
    // Freeze the header row
    sheet.setFrozenRows(1);
    
    // Auto-resize columns
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  
  return sheet;
}

/**
 * Check if an application is a duplicate
 */
function isDuplicate(sheet, uniqueKey) {
  if (!uniqueKey) return false;
  
  const data = sheet.getDataRange().getValues();
  const uniqueKeyColumn = HEADERS.indexOf('Unique Key') + 1; // Convert to 1-based index
  
  for (let i = 1; i < data.length; i++) { // Skip header row
    if (data[i][uniqueKeyColumn - 1] === uniqueKey) {
      return true;
    }
  }
  
  return false;
}

/**
 * Utility function to compare arrays
 */
function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Test function to verify the setup
 */
function testSetup() {
  const testData = {
    company: 'Test Company',
    role: 'Test Role',
    location: 'Test Location',
    source: 'test.com',
    ats: 'Test',
    jobUrl: 'https://test.com/job/123',
    jobId: '123',
    appliedDate: new Date().toISOString(),
    status: 'Applied',
    notes: 'Test application',
    resumeVersion: 'v1.0',
    uniqueKey: 'test123'
  };
  
  const mockEvent = {
    postData: {
      contents: JSON.stringify(testData)
    }
  };
  
  const result = doPost(mockEvent);
  console.log('Test result:', result.getContent());
}

/**
 * Function to clear all data (useful for testing)
 */
function clearAllData() {
  const spreadsheet = getOrCreateSpreadsheet();
  const sheet = getOrCreateSheet(spreadsheet);
  
  // Clear all data except headers
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    sheet.getRange(2, 1, lastRow - 1, HEADERS.length).clear();
  }
  
  console.log('All data cleared');
}

/**
 * Function to get statistics about applications
 */
function getApplicationStats() {
  const spreadsheet = getOrCreateSpreadsheet();
  const sheet = getOrCreateSheet(spreadsheet);
  
  const data = sheet.getDataRange().getValues();
  const totalApplications = data.length - 1; // Subtract header row
  
  // Count applications by company
  const companyCounts = {};
  for (let i = 1; i < data.length; i++) {
    const company = data[i][1]; // Company column
    companyCounts[company] = (companyCounts[company] || 0) + 1;
  }
  
  // Count applications by ATS
  const atsCounts = {};
  for (let i = 1; i < data.length; i++) {
    const ats = data[i][5]; // ATS column
    atsCounts[ats] = (atsCounts[ats] || 0) + 1;
  }
  
  return {
    totalApplications,
    companyCounts,
    atsCounts
  };
}

