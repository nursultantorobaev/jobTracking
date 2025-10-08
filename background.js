// Background service worker for Job Application Tracker
console.log('Job Application Tracker background script loaded');

// Initialize default settings on install
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    // Set default settings
    await chrome.storage.sync.set({
      enabledDomains: {
        'linkedin.com': true,
        'indeed.com': true,
        'glassdoor.com': true,
        'greenhouse.io': true,
        'lever.co': true,
        'workdayjobs.com': true,
        'myworkdayjobs.com': true
      },
      spreadsheetId: '',
      sheetName: 'Job Applications',
      resumeVersion: 'v1.0',
      integrationMethod: 'appsscript', // 'appsscript' or 'oauth'
      appsScriptUrl: '',
      lastApplications: []
    });
    
    console.log('Default settings initialized');
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);
  
  switch (message.type) {
    case 'JOB_APPLICATION_DETECTED':
      handleJobApplication(message.data, sender.tab);
      break;
      
    case 'GET_SETTINGS':
      getSettings().then(sendResponse);
      return true; // Keep message channel open for async response
      
    case 'UPDATE_SETTINGS':
      updateSettings(message.settings).then(sendResponse);
      return true;
      
    case 'GET_RECENT_APPLICATIONS':
      getRecentApplications().then(sendResponse);
      return true;
      
    default:
      console.warn('Unknown message type:', message.type);
  }
});

// Handle job application data
async function handleJobApplication(data, tab) {
  try {
    console.log('Processing job application:', data);
    
    // Check if we should skip this application (deduplication)
    const shouldSkip = await checkDuplicate(data);
    if (shouldSkip) {
      console.log('Skipping duplicate application');
      showNotification('Already logged', 'This application was already tracked recently');
      return;
    }
    
    // Get current settings
    const settings = await getSettings();
    
    // Validate required settings
    if (!settings.spreadsheetId && settings.integrationMethod === 'oauth') {
      showNotification('Configuration Error', 'Please set your Google Sheets ID in options');
      return;
    }
    
    if (!settings.appsScriptUrl && settings.integrationMethod === 'appsscript') {
      showNotification('Configuration Error', 'Please set your Apps Script URL in options');
      return;
    }
    
    // Add metadata
    const applicationData = {
      ...data,
      appliedDate: new Date().toISOString(),
      status: 'Applied',
      notes: '',
      resumeVersion: settings.resumeVersion,
      uniqueKey: generateUniqueKey(data)
    };
    
    // Send to Google Sheets
    const success = await sendToGoogleSheets(applicationData, settings);
    
    if (success) {
      // Store in local cache for deduplication
      await storeApplication(applicationData);
      
      // Update recent applications list
      await updateRecentApplications(applicationData);
      
      showNotification('Application Logged', `Successfully logged application for ${data.role} at ${data.company}`);
    } else {
      showNotification('Logging Failed', 'Failed to log application to Google Sheets');
    }
    
  } catch (error) {
    console.error('Error handling job application:', error);
    showNotification('Error', 'An error occurred while processing the application');
  }
}

// Check for duplicate applications
async function checkDuplicate(data) {
  const uniqueKey = generateUniqueKey(data);
  const cache = await chrome.storage.local.get(['appliedCache']);
  const appliedCache = cache.appliedCache || {};
  
  // Check if this key exists and is within 24 hours
  if (appliedCache[uniqueKey]) {
    const lastApplied = new Date(appliedCache[uniqueKey]);
    const now = new Date();
    const hoursDiff = (now - lastApplied) / (1000 * 60 * 60);
    
    return hoursDiff < 24;
  }
  
  return false;
}

// Store application in cache
async function storeApplication(data) {
  const cache = await chrome.storage.local.get(['appliedCache']);
  const appliedCache = cache.appliedCache || {};
  
  appliedCache[data.uniqueKey] = data.appliedDate;
  
  await chrome.storage.local.set({ appliedCache });
}

// Generate unique key for deduplication
function generateUniqueKey(data) {
  const keyString = data.jobUrl || `${data.company}-${data.role}-${data.appliedDate}`;
  return btoa(keyString).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
}

// Send data to Google Sheets
async function sendToGoogleSheets(data, settings) {
  try {
    if (settings.integrationMethod === 'appsscript') {
      return await sendToAppsScript(data, settings.appsScriptUrl);
    } else {
      return await sendToSheetsAPI(data, settings);
    }
  } catch (error) {
    console.error('Error sending to Google Sheets:', error);
    return false;
  }
}

// Send to Apps Script endpoint
async function sendToAppsScript(data, url) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });
    
    return response.ok;
  } catch (error) {
    console.error('Apps Script request failed:', error);
    return false;
  }
}

// Send to Google Sheets API (OAuth)
async function sendToSheetsAPI(data, settings) {
  try {
    // This would require OAuth implementation
    // For now, return false to indicate OAuth is not implemented
    console.log('OAuth integration not yet implemented');
    return false;
  } catch (error) {
    console.error('Sheets API request failed:', error);
    return false;
  }
}

// Get settings
async function getSettings() {
  const result = await chrome.storage.sync.get([
    'enabledDomains',
    'spreadsheetId',
    'sheetName',
    'resumeVersion',
    'integrationMethod',
    'appsScriptUrl'
  ]);
  
  return {
    enabledDomains: result.enabledDomains || {},
    spreadsheetId: result.spreadsheetId || '',
    sheetName: result.sheetName || 'Job Applications',
    resumeVersion: result.resumeVersion || 'v1.0',
    integrationMethod: result.integrationMethod || 'appsscript',
    appsScriptUrl: result.appsScriptUrl || ''
  };
}

// Update settings
async function updateSettings(settings) {
  await chrome.storage.sync.set(settings);
  return true;
}

// Get recent applications
async function getRecentApplications() {
  const result = await chrome.storage.local.get(['lastApplications']);
  return result.lastApplications || [];
}

// Update recent applications list
async function updateRecentApplications(applicationData) {
  const result = await chrome.storage.local.get(['lastApplications']);
  let lastApplications = result.lastApplications || [];
  
  // Add new application to the beginning
  lastApplications.unshift(applicationData);
  
  // Keep only last 10
  lastApplications = lastApplications.slice(0, 10);
  
  await chrome.storage.local.set({ lastApplications });
}

// Show notification
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: title,
    message: message
  });
}

// Handle tab updates for SPA navigation
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Check if this is a job application confirmation page
    const url = new URL(tab.url);
    const domain = url.hostname;
    
    // Send message to content script to re-check for application confirmation
    chrome.tabs.sendMessage(tabId, { type: 'CHECK_APPLICATION_STATUS' }).catch(() => {
      // Ignore errors if content script is not ready
    });
  }
});

