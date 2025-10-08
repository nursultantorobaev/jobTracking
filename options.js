// Options page JavaScript for Job Application Tracker

document.addEventListener('DOMContentLoaded', function() {
    const statusDiv = document.getElementById('status');
    const saveButton = document.getElementById('save-settings');
    const testButton = document.getElementById('test-connection');
    const resetButton = document.getElementById('reset-settings');
    const integrationOptions = document.querySelectorAll('.integration-option');
    const appsscriptSettings = document.getElementById('appsscript-settings');
    const oauthSettings = document.getElementById('oauth-settings');
    const setupGuideLink = document.getElementById('setup-guide-link');
    
    // Initialize options page
    init();
    
    async function init() {
        try {
            // Load current settings
            const settings = await loadSettings();
            
            // Populate form with current settings
            populateForm(settings);
            
            // Setup event listeners
            setupEventListeners();
            
        } catch (error) {
            console.error('Error initializing options:', error);
            showStatus('Failed to load settings', 'error');
        }
    }
    
    async function loadSettings() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, resolve);
        });
    }
    
    function populateForm(settings) {
        // Integration method
        const integrationMethod = settings.integrationMethod || 'appsscript';
        document.querySelector(`input[name="integrationMethod"][value="${integrationMethod}"]`).checked = true;
        updateIntegrationMethod(integrationMethod);
        
        // Apps Script settings
        document.getElementById('appsScriptUrl').value = settings.appsScriptUrl || '';
        
        // OAuth settings
        document.getElementById('spreadsheetId').value = settings.spreadsheetId || '';
        document.getElementById('sheetName').value = settings.sheetName || 'Job Applications';
        
        // General settings
        document.getElementById('resumeVersion').value = settings.resumeVersion || 'v1.0';
        
        // Enabled domains
        const enabledDomains = settings.enabledDomains || {};
        Object.keys(enabledDomains).forEach(domain => {
            const checkbox = document.getElementById(domain.replace('.com', '').replace('.io', '').replace('.co', ''));
            if (checkbox) {
                checkbox.checked = enabledDomains[domain] !== false;
            }
        });
    }
    
    function setupEventListeners() {
        // Integration method change
        integrationOptions.forEach(option => {
            option.addEventListener('click', function() {
                const method = this.dataset.method;
                document.querySelector(`input[name="integrationMethod"][value="${method}"]`).checked = true;
                updateIntegrationMethod(method);
            });
        });
        
        // Save settings
        saveButton.addEventListener('click', saveSettings);
        
        // Test connection
        testButton.addEventListener('click', testConnection);
        
        // Reset settings
        resetButton.addEventListener('click', resetSettings);
        
        // Setup guide link
        setupGuideLink.addEventListener('click', function(e) {
            e.preventDefault();
            showSetupGuide();
        });
    }
    
    function updateIntegrationMethod(method) {
        // Update visual selection
        integrationOptions.forEach(option => {
            option.classList.toggle('selected', option.dataset.method === method);
        });
        
        // Show/hide relevant settings
        if (method === 'appsscript') {
            appsscriptSettings.classList.remove('hidden');
            oauthSettings.classList.add('hidden');
        } else {
            appsscriptSettings.classList.add('hidden');
            oauthSettings.classList.remove('hidden');
        }
    }
    
    async function saveSettings() {
        try {
            saveButton.disabled = true;
            saveButton.textContent = 'Saving...';
            
            const settings = {
                integrationMethod: document.querySelector('input[name="integrationMethod"]:checked').value,
                appsScriptUrl: document.getElementById('appsScriptUrl').value.trim(),
                spreadsheetId: document.getElementById('spreadsheetId').value.trim(),
                sheetName: document.getElementById('sheetName').value.trim(),
                resumeVersion: document.getElementById('resumeVersion').value.trim(),
                enabledDomains: {
                    'linkedin.com': document.getElementById('linkedin').checked,
                    'indeed.com': document.getElementById('indeed').checked,
                    'glassdoor.com': document.getElementById('glassdoor').checked,
                    'greenhouse.io': document.getElementById('greenhouse').checked,
                    'lever.co': document.getElementById('lever').checked,
                    'workdayjobs.com': document.getElementById('workday').checked,
                    'myworkdayjobs.com': document.getElementById('workday').checked
                }
            };
            
            // Validate settings
            const validation = validateSettings(settings);
            if (!validation.valid) {
                showStatus(validation.message, 'error');
                return;
            }
            
            // Save settings
            const success = await new Promise((resolve) => {
                chrome.runtime.sendMessage({ 
                    type: 'UPDATE_SETTINGS', 
                    settings: settings 
                }, resolve);
            });
            
            if (success) {
                showStatus('Settings saved successfully!', 'success');
            } else {
                showStatus('Failed to save settings', 'error');
            }
            
        } catch (error) {
            console.error('Error saving settings:', error);
            showStatus('Error saving settings', 'error');
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = 'Save Settings';
        }
    }
    
    function validateSettings(settings) {
        if (settings.integrationMethod === 'appsscript') {
            if (!settings.appsScriptUrl) {
                return { valid: false, message: 'Apps Script URL is required' };
            }
            if (!settings.appsScriptUrl.startsWith('https://script.google.com/')) {
                return { valid: false, message: 'Invalid Apps Script URL format' };
            }
        } else if (settings.integrationMethod === 'oauth') {
            if (!settings.spreadsheetId) {
                return { valid: false, message: 'Google Sheets ID is required' };
            }
        }
        
        // Resume version is optional, provide default if empty
        if (!settings.resumeVersion) {
            settings.resumeVersion = 'v1.0';
        }
        
        return { valid: true };
    }
    
    async function testConnection() {
        try {
            testButton.disabled = true;
            testButton.textContent = 'Testing...';
            
            const settings = {
                integrationMethod: document.querySelector('input[name="integrationMethod"]:checked').value,
                appsScriptUrl: document.getElementById('appsScriptUrl').value.trim(),
                spreadsheetId: document.getElementById('spreadsheetId').value.trim(),
                sheetName: document.getElementById('sheetName').value.trim(),
                resumeVersion: document.getElementById('resumeVersion').value.trim() || 'v1.0'
            };
            
            // Validate settings first
            const validation = validateSettings(settings);
            if (!validation.valid) {
                showStatus(validation.message, 'error');
                return;
            }
            
            // Test the connection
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
                resumeVersion: settings.resumeVersion || 'v1.0',
                uniqueKey: 'test_' + Date.now()
            };
            
            let success = false;
            if (settings.integrationMethod === 'appsscript') {
                success = await testAppsScriptConnection(settings.appsScriptUrl, testData);
            } else {
                showStatus('OAuth testing not yet implemented', 'info');
                return;
            }
            
            if (success) {
                showStatus('Connection test successful!', 'success');
            } else {
                showStatus('Connection test failed. Check the console for details.', 'error');
            }
            
        } catch (error) {
            console.error('Error testing connection:', error);
            showStatus('Error testing connection', 'error');
        } finally {
            testButton.disabled = false;
            testButton.textContent = 'Test Connection';
        }
    }
    
    async function testAppsScriptConnection(url, testData) {
        try {
            console.log('Testing Apps Script URL:', url);
            console.log('Test data:', testData);
            
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(testData)
            });
            
            console.log('Response status:', response.status);
            console.log('Response ok:', response.ok);
            
            if (response.ok) {
                const result = await response.json();
                console.log('Response data:', result);
                return result.success === true;
            } else {
                const errorText = await response.text();
                console.log('Error response:', errorText);
                showStatus(`Connection failed: ${response.status} - ${errorText}`, 'error');
                return false;
            }
            
        } catch (error) {
            console.error('Apps Script test failed:', error);
            showStatus(`Connection error: ${error.message}`, 'error');
            return false;
        }
    }
    
    async function resetSettings() {
        if (confirm('Are you sure you want to reset all settings to defaults?')) {
            try {
                resetButton.disabled = true;
                resetButton.textContent = 'Resetting...';
                
                // Reset to default settings
                const defaultSettings = {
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
                    integrationMethod: 'appsscript',
                    appsScriptUrl: ''
                };
                
                const success = await new Promise((resolve) => {
                    chrome.runtime.sendMessage({ 
                        type: 'UPDATE_SETTINGS', 
                        settings: defaultSettings 
                    }, resolve);
                });
                
                if (success) {
                    populateForm(defaultSettings);
                    showStatus('Settings reset to defaults', 'success');
                } else {
                    showStatus('Failed to reset settings', 'error');
                }
                
            } catch (error) {
                console.error('Error resetting settings:', error);
                showStatus('Error resetting settings', 'error');
            } finally {
                resetButton.disabled = false;
                resetButton.textContent = 'Reset to Defaults';
            }
        }
    }
    
    function showSetupGuide() {
        const guide = `
# Google Apps Script Setup Guide

## Step 1: Create a Google Apps Script Project
1. Go to [script.google.com](https://script.google.com)
2. Click "New Project"
3. Replace the default code with the code from the apps-script/Code.gs file

## Step 2: Configure the Script
1. Update the SPREADSHEET_ID constant with your Google Sheets ID
2. Update the SHEET_NAME constant if needed

## Step 3: Deploy as Web App
1. Click "Deploy" > "New deployment"
2. Choose "Web app" as the type
3. Set "Execute as" to "Me"
4. Set "Who has access" to "Anyone"
5. Click "Deploy"
6. Copy the web app URL

## Step 4: Configure Extension
1. Paste the web app URL in the Apps Script URL field above
2. Click "Test Connection" to verify it works
3. Save your settings

## Step 5: Create Google Sheet (Optional)
If you don't have a Google Sheet yet:
1. Go to [sheets.google.com](https://sheets.google.com)
2. Create a new spreadsheet
3. Copy the ID from the URL
4. Update the SPREADSHEET_ID in your Apps Script
        `;
        
        // Open in new tab or show in modal
        const newWindow = window.open('', '_blank');
        newWindow.document.write(`
            <html>
                <head><title>Setup Guide</title></head>
                <body style="font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto;">
                    <pre style="white-space: pre-wrap; line-height: 1.6;">${guide}</pre>
                </body>
            </html>
        `);
    }
    
    function showStatus(message, type) {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type}`;
        statusDiv.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            statusDiv.style.display = 'none';
        }, 5000);
    }
});
