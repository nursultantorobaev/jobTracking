// Indeed job application tracker
console.log('Indeed content script loaded');

// Load the shared scraper utility
const script = document.createElement('script');
script.src = chrome.runtime.getURL('utils/scraper.js');
script.onload = function() {
  this.remove();
  initIndeedScraper();
};
(document.head || document.documentElement).appendChild(script);

function initIndeedScraper() {
  class IndeedScraper extends JobScraper {
    constructor() {
      super('indeed.com');
    }

    isApplicationConfirmationPage() {
      // Check for Indeed application confirmation indicators
      const confirmationSelectors = [
        '.ia-IndeedApplySuccess',
        '.indeed-apply-success',
        '.application-success',
        '[data-testid="application-success"]',
        '.ia-IndeedApplySuccessMessage',
        '.indeed-apply__success',
        '.indeed-apply__confirmation',
        '.indeed-apply__thank-you',
        '.indeed-apply__complete',
        '.indeed-apply__confirmed',
        '.application-submitted',
        '.application-sent',
        '.application-received',
        '.application-complete',
        '.application-confirmed',
        '.success-message',
        '.confirmation-message',
        '.thank-you-message',
        '.easy-apply-success',
        '.quick-apply-success',
        '.one-click-success',
        '[data-testid="application-submitted"]',
        '[data-testid="success-message"]',
        '[data-testid="confirmation-message"]',
        '.ia-IndeedApply__success',
        '.ia-IndeedApply__confirmation',
        '.ia-IndeedApply__thank-you',
        '.ia-IndeedApply__complete',
        '.ia-IndeedApply__confirmed'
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
        console.error('Error extracting Indeed job data:', error);
        return null;
      }
    }

    extractFromStructuredData() {
      // Look for JSON-LD structured data
      const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
      
      for (const script of jsonLdScripts) {
        try {
          const data = JSON.parse(script.textContent);
          
          if (data['@type'] === 'JobPosting') {
            return {
              company: data.hiringOrganization?.name,
              role: data.title,
              location: data.jobLocation?.address?.addressLocality,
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
        '.jobsearch-JobInfoHeader-title',
        ['.jobTitle', '.job-title', 'h1', '.jobsearch-JobInfoHeader-title-text']
      );

      // Extract company name
      const company = this.getTextContent(
        '.jobsearch-CompanyInfoContainer a',
        ['.jobsearch-CompanyInfoContainer', '.companyName', '.company-name']
      );

      // Extract location
      const location = this.getTextContent(
        '.jobsearch-JobInfoHeader-subtitle',
        ['.jobsearch-JobInfoHeader-subtitle', '.job-location', '.location']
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
      // Indeed job ID patterns
      const patterns = [
        /\/viewjob\?jk=([a-zA-Z0-9]+)/,
        /\/jobs\/view\/([a-zA-Z0-9]+)/,
        /jk=([a-zA-Z0-9]+)/,
        /\/job\/([a-zA-Z0-9]+)/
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
      return 'Indeed';
    }
  }

  // Initialize the scraper
  new IndeedScraper();
}

