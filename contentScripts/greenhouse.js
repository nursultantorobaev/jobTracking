// Greenhouse job application tracker
console.log('Greenhouse content script loaded');

// Load the shared scraper utility
const script = document.createElement('script');
script.src = chrome.runtime.getURL('utils/scraper.js');
script.onload = function() {
  this.remove();
  initGreenhouseScraper();
};
(document.head || document.documentElement).appendChild(script);

function initGreenhouseScraper() {
  class GreenhouseScraper extends JobScraper {
    constructor() {
      super('greenhouse.io');
    }

    isApplicationConfirmationPage() {
      // Check for Greenhouse application confirmation indicators
      const confirmationSelectors = [
        '.application-success',
        '.application-submitted',
        '.success-message',
        '[data-testid="application-success"]',
        '.application-complete'
      ];

      // Check for confirmation text
      const confirmationTexts = [
        'application submitted',
        'application sent',
        'thank you for applying',
        'your application has been submitted',
        'application received',
        'successfully applied',
        'application complete'
      ];

      // Check selectors
      for (const selector of confirmationSelectors) {
        const element = document.querySelector(selector);
        if (element) {
          return true;
        }
      }

      // Check for confirmation text in the page
      const pageText = document.body.textContent.toLowerCase();
      return confirmationTexts.some(text => pageText.includes(text));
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
        console.error('Error extracting Greenhouse job data:', error);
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
        '.app-title',
        ['.job-title', 'h1', '.position-title', '.job-name']
      );

      // Extract company name
      const company = this.getTextContent(
        '.company-name',
        ['.company', '.employer', '.organization']
      );

      // Extract location
      const location = this.getTextContent(
        '.location',
        ['.job-location', '.position-location', '.office-location']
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
      // Greenhouse job ID patterns
      const patterns = [
        /\/jobs\/(\d+)/,
        /\/apply\/(\d+)/,
        /jobId=(\d+)/,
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

    getATSName() {
      return 'Greenhouse';
    }
  }

  // Initialize the scraper
  new GreenhouseScraper();
}

