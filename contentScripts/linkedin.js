// LinkedIn job application tracker
console.log('LinkedIn content script loaded');
console.log('Current URL:', window.location.href);
console.log('Extension ID:', chrome.runtime.id);

// Load the shared scraper utility
const script = document.createElement('script');
script.src = chrome.runtime.getURL('utils/scraper.js');
script.onload = function() {
  this.remove();
  initLinkedInScraper();
};
(document.head || document.documentElement).appendChild(script);

function initLinkedInScraper() {
  class LinkedInScraper extends JobScraper {
    constructor() {
      super('linkedin.com');
    }

    isApplicationConfirmationPage() {
      // Check for LinkedIn application confirmation indicators
      const confirmationSelectors = [
        '[data-test-id="application-submitted"]',
        '.application-submitted',
        '.job-application-success',
        '[data-test="application-submitted"]',
        '.jobs-apply-success',
        '.jobs-apply__success-message',
        '.jobs-apply__success',
        '.application-success',
        '.success-message',
        '.confirmation-message',
        '.thank-you-message',
        '.application-complete',
        '.application-confirmed',
        '.easy-apply-success',
        '.quick-apply-success',
        '.one-click-success',
        '[data-testid="application-success"]',
        '[data-testid="application-submitted"]',
        '[data-testid="success-message"]',
        '[data-testid="confirmation-message"]',
        '.jobs-apply__confirmation',
        '.jobs-apply__thank-you',
        '.jobs-apply__complete',
        '.jobs-apply__confirmed'
      ];

      // Check selectors first
      for (const selector of confirmationSelectors) {
        const element = document.querySelector(selector);
        if (element) {
          console.log(`Found confirmation element with selector: ${selector}`);
          return true;
        }
      }

      // Check for confirmation text in the page using the improved base method
      const pageText = document.body.textContent;
      const hasConfirmationText = this.isApplicationConfirmationText(pageText);
      
      if (hasConfirmationText) {
        console.log('Found confirmation text in page content');
      }
      
      return hasConfirmationText;
    }

    extractJobData() {
      try {
        // Try to extract from structured data first
        const structuredData = this.extractFromStructuredData();
        if (structuredData) {
          return structuredData;
        }

        // Fallback to DOM scraping
        return this.extractFromDOM();
      } catch (error) {
        console.error('Error extracting LinkedIn job data:', error);
        return null;
      }
    }

    extractFromStructuredData() {
      // Look for JSON-LD structured data
      const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
      
      for (const script of jsonLdScripts) {
        try {
          const data = JSON.parse(script.textContent);
          
          if (data['@type'] === 'JobPosting' || data['@type'] === 'JobApplication') {
            return {
              company: data.hiringOrganization?.name || data.employer?.name,
              role: data.title || data.jobTitle,
              location: data.jobLocation?.address?.addressLocality || data.location,
              jobUrl: data.url || this.getCanonicalUrl(),
              jobId: this.extractJobIdFromUrl(data.url || window.location.href)
            };
          }
        } catch (e) {
          // Continue to next script
        }
      }
      
      return null;
    }

    extractFromDOM() {
      // Extract job title
      const role = this.getTextContent(
        '.jobs-unified-top-card__job-title',
        ['.job-title', '.jobs-details__job-title', 'h1', '.jobs-unified-top-card__job-title-text']
      );

      // Extract company name
      const company = this.getTextContent(
        '.jobs-unified-top-card__company-name a',
        ['.jobs-unified-top-card__company-name', '.company-name', '.jobs-details__company-name']
      );

      // Extract location
      const location = this.getTextContent(
        '.jobs-unified-top-card__bullet',
        ['.jobs-unified-top-card__location', '.job-location', '.jobs-details__location']
      );

      // Get job URL
      const jobUrl = this.getCanonicalUrl();

      // Extract job ID from URL
      const jobId = this.extractJobIdFromUrl(jobUrl);

      // If we have at least role and company, return the data
      if (role && company) {
        return {
          company: this.cleanText(company),
          role: this.cleanText(role),
          location: location ? this.cleanText(location) : null,
          jobUrl: jobUrl,
          jobId: jobId
        };
      }

      return null;
    }

    extractJobIdFromUrl(url) {
      // LinkedIn job ID patterns
      const patterns = [
        /\/jobs\/view\/(\d+)/,
        /\/jobs\/collections\/recommended\/\?currentJobId=(\d+)/,
        /jobId=(\d+)/,
        /\/jobs\/\d+\/(\d+)/
      ];
      
      for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
          return match[1];
        }
      }
      
      return null;
    }

    getATSName() {
      return 'LinkedIn';
    }
  }

  // Initialize the scraper
  new LinkedInScraper();
}

