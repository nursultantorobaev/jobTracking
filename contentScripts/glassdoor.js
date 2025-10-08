// Glassdoor job application tracker
console.log('Glassdoor content script loaded');

// Load the shared scraper utility
const script = document.createElement('script');
script.src = chrome.runtime.getURL('utils/scraper.js');
script.onload = function() {
  this.remove();
  initGlassdoorScraper();
};
(document.head || document.documentElement).appendChild(script);

function initGlassdoorScraper() {
  class GlassdoorScraper extends JobScraper {
    constructor() {
      super('glassdoor.com');
    }

    isApplicationConfirmationPage() {
      // Check for Glassdoor application confirmation indicators
      const confirmationSelectors = [
        '.application-success',
        '.job-application-success',
        '.gd-application-success',
        '[data-test="application-success"]',
        '.application-submitted'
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
        console.error('Error extracting Glassdoor job data:', error);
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
        '.jobTitle',
        ['.job-title', 'h1', '.JobTitle', '.jobsearch-JobInfoHeader-title']
      );

      // Extract company name
      const company = this.getTextContent(
        '.employerName',
        ['.employer-name', '.companyName', '.company-name', '.employer-name a']
      );

      // Extract location
      const location = this.getTextContent(
        '.location',
        ['.job-location', '.location-info', '.jobLocation']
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
      // Glassdoor job ID patterns
      const patterns = [
        /\/Job\/.*-(\d+)\.htm/,
        /\/jobs\/view\/(\d+)/,
        /jobId=(\d+)/,
        /\/job\/(\d+)/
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
      return 'Glassdoor';
    }
  }

  // Initialize the scraper
  new GlassdoorScraper();
}

