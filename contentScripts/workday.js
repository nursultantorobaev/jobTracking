// Workday job application tracker
console.log('Workday content script loaded');

// Load the shared scraper utility
const script = document.createElement('script');
script.src = chrome.runtime.getURL('utils/scraper.js');
script.onload = function() {
  this.remove();
  initWorkdayScraper();
};
(document.head || document.documentElement).appendChild(script);

function initWorkdayScraper() {
  class WorkdayScraper extends JobScraper {
    constructor() {
      super('workdayjobs.com');
    }

    isApplicationConfirmationPage() {
      // Check for Workday application confirmation indicators
      const confirmationSelectors = [
        '.application-success',
        '.application-submitted',
        '.success-message',
        '[data-testid="application-success"]',
        '.application-complete',
        '.thank-you',
        '.confirmation-message'
      ];

      // Check for confirmation text
      const confirmationTexts = [
        'application submitted',
        'application sent',
        'thank you for applying',
        'your application has been submitted',
        'application received',
        'successfully applied',
        'application complete',
        'thank you for your interest',
        'application has been received'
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
        console.error('Error extracting Workday job data:', error);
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
        '.job-title',
        ['h1', '.position-title', '.job-name', '.job-header-title']
      );

      // Extract company name
      const company = this.getTextContent(
        '.company-name',
        ['.company', '.employer', '.organization', '.job-company']
      );

      // Extract location
      const location = this.getTextContent(
        '.job-location',
        ['.location', '.position-location', '.office-location', '.job-location-text']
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
      // Workday job ID patterns
      const patterns = [
        /\/job\/([^\/]+)/,
        /\/jobs\/([^\/]+)/,
        /jobId=([^&]+)/,
        /\/\d+\/([^\/]+)/,
        /\/([^\/]+)_\d+/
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
      return 'Workday';
    }
  }

  // Initialize the scraper
  new WorkdayScraper();
}

