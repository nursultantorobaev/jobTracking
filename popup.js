// Popup JavaScript for Job Application Tracker

document.addEventListener('DOMContentLoaded', function() {
    const statusDiv = document.getElementById('status');
    const statusText = document.getElementById('status-text');
    const errorDiv = document.getElementById('error');
    const applicationsContainer = document.getElementById('applications-container');
    const totalApplicationsSpan = document.getElementById('total-applications');
    const thisWeekSpan = document.getElementById('this-week');
    const openOptionsLink = document.getElementById('open-options');
    const openSheetLink = document.getElementById('open-sheet');
    
    // Initialize popup
    init();
    
    async function init() {
        try {
            // Load settings and applications
            const [settings, applications] = await Promise.all([
                loadSettings(),
                loadRecentApplications()
            ]);
            
            // Update status
            updateStatus(settings);
            
            // Update stats
            updateStats(applications);
            
            // Display applications
            displayApplications(applications);
            
            // Setup event listeners
            setupEventListeners(settings);
            
        } catch (error) {
            console.error('Error initializing popup:', error);
            showError('Failed to load data');
        }
    }
    
    async function loadSettings() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, resolve);
        });
    }
    
    async function loadRecentApplications() {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: 'GET_RECENT_APPLICATIONS' }, resolve);
        });
    }
    
    function updateStatus(settings) {
        const hasValidConfig = validateConfiguration(settings);
        
        if (hasValidConfig) {
            statusDiv.className = 'status enabled';
            statusText.textContent = 'Extension is active and configured';
        } else {
            statusDiv.className = 'status disabled';
            statusText.textContent = 'Configuration required - click Settings';
        }
    }
    
    function validateConfiguration(settings) {
        if (settings.integrationMethod === 'appsscript') {
            return !!settings.appsScriptUrl;
        } else if (settings.integrationMethod === 'oauth') {
            return !!settings.spreadsheetId;
        }
        return false;
    }
    
    function updateStats(applications) {
        const total = applications.length;
        const thisWeek = applications.filter(app => {
            const appDate = new Date(app.appliedDate);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return appDate >= weekAgo;
        }).length;
        
        totalApplicationsSpan.textContent = total;
        thisWeekSpan.textContent = thisWeek;
    }
    
    function displayApplications(applications) {
        if (applications.length === 0) {
            applicationsContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📝</div>
                    <h3>No applications yet</h3>
                    <p>Apply to jobs on supported sites and they'll appear here automatically</p>
                </div>
            `;
            return;
        }
        
        const applicationsHTML = applications.map(app => {
            const date = new Date(app.appliedDate);
            const formattedDate = date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
            
            return `
                <div class="application-item">
                    <div class="application-header">
                        <div>
                            <div class="application-title">${escapeHtml(app.role || 'Unknown Role')}</div>
                            <div class="application-company">${escapeHtml(app.company || 'Unknown Company')}</div>
                        </div>
                        <div class="application-ats">${escapeHtml(app.ats || app.source)}</div>
                    </div>
                    <div class="application-meta">
                        <span class="application-date">${formattedDate}</span>
                        ${app.location ? `<span>📍 ${escapeHtml(app.location)}</span>` : ''}
                    </div>
                </div>
            `;
        }).join('');
        
        applicationsContainer.innerHTML = applicationsHTML;
    }
    
    function setupEventListeners(settings) {
        // Open options page
        openOptionsLink.addEventListener('click', function(e) {
            e.preventDefault();
            chrome.runtime.openOptionsPage();
        });
        
        // Open Google Sheet
        openSheetLink.addEventListener('click', function(e) {
            e.preventDefault();
            if (settings.integrationMethod === 'oauth' && settings.spreadsheetId) {
                const sheetUrl = `https://docs.google.com/spreadsheets/d/${settings.spreadsheetId}/edit`;
                chrome.tabs.create({ url: sheetUrl });
            } else {
                showError('Google Sheets URL not configured');
            }
        });
    }
    
    function showError(message) {
        errorDiv.textContent = message;
        errorDiv.style.display = 'block';
        
        // Hide after 5 seconds
        setTimeout(() => {
            errorDiv.style.display = 'none';
        }, 5000);
    }
    
    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === 'APPLICATION_ADDED') {
            // Refresh the popup data
            init();
        }
    });
});


