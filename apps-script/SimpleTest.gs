/**
 * Simple test version of the Apps Script for debugging
 * Use this to test the connection first
 */

// Configuration - Update this with your Google Sheets ID
const SPREADSHEET_ID = '13_-wFkVd8REbZgTUhjgwcoQo1NwIejmt47N7QQ62Eec';

/**
 * Main function to handle POST requests from the Chrome extension
 */
function doPost(e) {
  try {
    console.log('Received request:', e);
    
    // Parse the request data
    const data = JSON.parse(e.postData.contents);
    console.log('Parsed data:', data);
    
    // Validate required fields
    if (!data.company || !data.role) {
      return ContentService
        .createTextOutput(JSON.stringify({
          success: false,
          error: 'Missing required fields: company and role are required'
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Get the spreadsheet
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName('Job Applications');
    
    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = spreadsheet.insertSheet('Job Applications');
      
      // Add headers
      const headers = [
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
      
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
      sheet.getRange(1, 1, 1, headers.length).setBackground('#f0f0f0');
      sheet.setFrozenRows(1);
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
    
    console.log('Successfully added row:', rowData);
    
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

