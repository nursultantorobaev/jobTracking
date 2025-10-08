// Shared scraper utilities for job application tracking

class JobScraper {
  constructor(domain) {
    this.domain = domain;
    this.isEnabled = true;
    this.init();
  }

  async init() {
    // Check if this domain is enabled
    const settings = await this.getSettings();
    this.isEnabled = settings.enabledDomains[this.domain] !== false;
    
    if (!this.isEnabled) {
      console.log(`Job scraper disabled for ${this.domain}`);
      return;
    }

    // Start monitoring
    this.startMonitoring();
    
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'CHECK_APPLICATION_STATUS') {
        this.checkApplicationStatus();
      }
    });
  }

  async getSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, resolve);
    });
  }

  startMonitoring() {
    // Initial check
    this.checkApplicationStatus();
    
    // Monitor for SPA navigation
    this.monitorSPANavigation();
    
    // Monitor for dynamic content changes
    this.monitorContentChanges();
  }

  monitorSPANavigation() {
    // Listen for history changes (SPA navigation)
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    history.pushState = function(...args) {
      originalPushState.apply(history, args);
      setTimeout(() => this.checkApplicationStatus(), 1000);
    }.bind(this);
    
    history.replaceState = function(...args) {
      originalReplaceState.apply(history, args);
      setTimeout(() => this.checkApplicationStatus(), 1000);
    }.bind(this);
    
    window.addEventListener('popstate', () => {
      setTimeout(() => this.checkApplicationStatus(), 1000);
    });
  }

  monitorContentChanges() {
    // Use MutationObserver to watch for dynamic content changes
    const observer = new MutationObserver((mutations) => {
      let shouldCheck = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if any added nodes contain application confirmation text
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const text = node.textContent || '';
              if (this.isApplicationConfirmationText(text)) {
                shouldCheck = true;
              }
            }
          });
        }
      });
      
      if (shouldCheck) {
        setTimeout(() => this.checkApplicationStatus(), 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  isApplicationConfirmationText(text) {
    const confirmationKeywords = [
      // Basic confirmation phrases
      'application submitted',
      'application sent',
      'application received',
      'application complete',
      'application successful',
      'application processed',
      'application confirmed',
      'application accepted',
      'application saved',
      'application recorded',
      
      // Thank you messages
      'thank you for applying',
      'thank you for your application',
      'thank you for your interest',
      'thanks for applying',
      'thanks for your application',
      
      // Success indicators
      'successfully applied',
      'applied successfully',
      'application was successful',
      'application has been submitted',
      'application has been sent',
      'application has been received',
      'application has been processed',
      'application has been confirmed',
      'application has been accepted',
      'application has been saved',
      'application has been recorded',
      
      // Your application status
      'your application has been',
      'your application was',
      'your application is',
      'your application will be',
      
      // Easy Apply specific
      'easy apply submitted',
      'easy apply sent',
      'easy apply received',
      'easy apply complete',
      'easy apply successful',
      
      // Quick apply
      'quick apply submitted',
      'quick apply sent',
      'quick apply received',
      'quick apply complete',
      'quick apply successful',
      
      // One-click apply
      'one click applied',
      'one-click applied',
      'one click application',
      'one-click application',
      
      // Generic success
      'applied',
      'submitted',
      'sent',
      'received',
      'complete',
      'successful',
      'confirmed',
      'accepted',
      'saved',
      'recorded',
      
      // Status messages
      'application status: submitted',
      'application status: received',
      'application status: complete',
      'application status: successful',
      
      // Next steps
      'next steps',
      'what happens next',
      'application review',
      'application under review',
      'we will review your application',
      'we will contact you',
      'you will hear from us',
      
      // Company specific
      'we have received your application',
      'we received your application',
      'your application is being reviewed',
      'your application is under review',
      'your application will be reviewed',
      'we will review your application',
      'our team will review your application',
      'hr team will review your application',
      'recruiting team will review your application',
      
      // Confirmation numbers
      'confirmation number',
      'application id',
      'reference number',
      'application reference',
      'submission id',
      'application tracking',
      
      // Email confirmations
      'confirmation email',
      'confirmation sent',
      'email confirmation',
      'check your email',
      'confirmation in your inbox'
    ];
    
    const lowerText = text.toLowerCase();
    
    // Check for any confirmation keywords
    const hasConfirmationKeyword = confirmationKeywords.some(keyword => lowerText.includes(keyword));
    
    // Additional checks for common patterns
    const hasApplicationPattern = /application\s+(submitted|sent|received|complete|successful|processed|confirmed|accepted|saved|recorded)/i.test(text);
    const hasThankYouPattern = /thank\s+you\s+for\s+(applying|your\s+application|your\s+interest)/i.test(text);
    const hasSuccessPattern = /successfully\s+(applied|submitted|sent|received|complete|processed|confirmed|accepted|saved|recorded)/i.test(text);
    const hasEasyApplyPattern = /easy\s+apply\s+(submitted|sent|received|complete|successful|processed|confirmed|accepted|saved|recorded)/i.test(text);
    const hasQuickApplyPattern = /quick\s+apply\s+(submitted|sent|received|complete|successful|processed|confirmed|accepted|saved|recorded)/i.test(text);
    
    return hasConfirmationKeyword || hasApplicationPattern || hasThankYouPattern || hasSuccessPattern || hasEasyApplyPattern || hasQuickApplyPattern;
  }

  checkApplicationStatus() {
    if (!this.isEnabled) return;
    
    console.log(`Checking application status for ${this.domain}`);
    
    // Check if we're on an application confirmation page
    if (this.isApplicationConfirmationPage()) {
      console.log('Application confirmation page detected');
      const jobData = this.extractJobData();
      if (jobData) {
        console.log('Job application detected:', jobData);
        this.sendJobData(jobData);
      } else {
        console.log('Could not extract job data from confirmation page');
      }
    } else {
      // Check if the page contains confirmation text even if not a dedicated confirmation page
      const pageText = document.body.textContent;
      if (this.isApplicationConfirmationText(pageText)) {
        console.log('Application confirmation text detected in page content');
        const jobData = this.extractJobData();
        if (jobData) {
          console.log('Job application detected from page text:', jobData);
          this.sendJobData(jobData);
        } else {
          console.log('Could not extract job data from page text');
        }
      }
    }
  }

  isApplicationConfirmationPage() {
    // Override in subclasses
    return false;
  }

  extractJobData() {
    // Override in subclasses
    return null;
  }

  sendJobData(jobData) {
    chrome.runtime.sendMessage({
      type: 'JOB_APPLICATION_DETECTED',
      data: {
        ...jobData,
        source: this.domain,
        ats: this.getATSName()
      }
    });
  }

  getATSName() {
    // Override in subclasses
    return this.domain;
  }

  // Utility methods for data extraction
  getTextContent(selector, fallbackSelectors = []) {
    const selectors = [selector, ...fallbackSelectors];
    
    for (const sel of selectors) {
      const element = document.querySelector(sel);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  getAttribute(selector, attribute, fallbackSelectors = []) {
    const selectors = [selector, ...fallbackSelectors];
    
    for (const sel of selectors) {
      const element = document.querySelector(sel);
      if (element && element.getAttribute(attribute)) {
        return element.getAttribute(attribute);
      }
    }
    
    return null;
  }

  getCanonicalUrl() {
    const canonical = document.querySelector('link[rel="canonical"]');
    return canonical ? canonical.href : window.location.href;
  }

  extractJobIdFromUrl(url) {
    // Common patterns for job IDs
    const patterns = [
      /\/jobs\/(\d+)/,
      /\/job\/(\d+)/,
      /\/apply\/(\d+)/,
      /jobId=(\d+)/,
      /id=(\d+)/,
      /\/\d+\//
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    
    return null;
  }

  cleanText(text) {
    if (!text) return '';
    return text.replace(/\s+/g, ' ').trim();
  }

  extractCompanyFromText(text) {
    // Common patterns to extract company name
    const patterns = [
      /at\s+([^,\n]+)/i,
      /for\s+([^,\n]+)/i,
      /company:\s*([^,\n]+)/i,
      /employer:\s*([^,\n]+)/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return this.cleanText(match[1]);
      }
    }
    
    return null;
  }

  extractRoleFromText(text) {
    // Common patterns to extract job title/role
    const patterns = [
      /position:\s*([^,\n]+)/i,
      /role:\s*([^,\n]+)/i,
      /title:\s*([^,\n]+)/i,
      /job:\s*([^,\n]+)/i,
      /applied for\s+([^,\n]+)/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return this.cleanText(match[1]);
      }
    }
    
    return null;
  }

  extractLocationFromText(text) {
    // Common patterns to extract location
    const patterns = [
      /location:\s*([^,\n]+)/i,
      /in\s+([^,\n]+)/i,
      /at\s+([^,\n]+)/i
    ];
    
    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return this.cleanText(match[1]);
      }
    }
    
    return null;
  }
}

// Export for use in content scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobScraper;
} else {
  window.JobScraper = JobScraper;
}

