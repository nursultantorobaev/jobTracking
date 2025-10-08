/**
 * Test harness for job application scrapers
 * 
 * This test file can be run in Node.js with JSDOM to test the scraper functionality
 * against the HTML fixtures.
 * 
 * To run: node scraper.test.js
 */

const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

// Mock Chrome APIs for testing
global.chrome = {
  runtime: {
    sendMessage: (message, callback) => {
      // Mock response
      if (message.type === 'GET_SETTINGS') {
        callback({
          enabledDomains: {
            'linkedin.com': true,
            'indeed.com': true,
            'glassdoor.com': true,
            'greenhouse.io': true,
            'lever.co': true,
            'workdayjobs.com': true
          }
        });
      }
    },
    getURL: (path) => `chrome-extension://test/${path}`
  },
  storage: {
    local: {
      get: (keys, callback) => callback({}),
      set: (data, callback) => callback()
    }
  }
};

// Load the scraper utility
const scraperCode = fs.readFileSync(path.join(__dirname, '../utils/scraper.js'), 'utf8');

// Test results
const testResults = [];

/**
 * Test a scraper against a fixture
 */
function testScraper(fixturePath, expectedData) {
  const fixtureHTML = fs.readFileSync(fixturePath, 'utf8');
  const dom = new JSDOM(fixtureHTML, {
    url: expectedData.url,
    runScripts: 'dangerously'
  });
  
  // Set up the global environment
  global.document = dom.window.document;
  global.window = dom.window;
  global.history = dom.window.history;
  global.Node = dom.window.Node;
  
  // Execute the scraper code
  eval(scraperCode);
  
  // Create a mock scraper instance
  class TestScraper extends JobScraper {
    constructor(domain) {
      super(domain);
    }
    
    isApplicationConfirmationPage() {
      return this.isApplicationConfirmationText(document.body.textContent);
    }
    
    extractJobData() {
      // Try structured data first
      const structuredData = this.extractFromStructuredData();
      if (structuredData) {
        return structuredData;
      }
      
      // Fallback to DOM scraping
      return this.extractFromDOM();
    }
    
    extractFromStructuredData() {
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
      // This would be implemented by each specific scraper
      return null;
    }
    
    getATSName() {
      return 'Test';
    }
  }
  
  const scraper = new TestScraper(expectedData.domain);
  
  // Test confirmation page detection
  const isConfirmationPage = scraper.isApplicationConfirmationPage();
  
  // Test data extraction
  const extractedData = scraper.extractJobData();
  
  return {
    fixture: path.basename(fixturePath),
    isConfirmationPage,
    extractedData,
    expectedData,
    passed: isConfirmationPage && extractedData && 
            extractedData.company === expectedData.company &&
            extractedData.role === expectedData.role
  };
}

/**
 * Run all tests
 */
function runTests() {
  console.log('🧪 Running Job Application Scraper Tests\n');
  
  const fixtures = [
    {
      path: path.join(__dirname, 'fixtures/linkedin-confirmation.html'),
      expected: {
        domain: 'linkedin.com',
        url: 'https://www.linkedin.com/jobs/view/1234567890',
        company: 'Tech Corp',
        role: 'Senior Software Engineer',
        location: 'San Francisco, CA'
      }
    },
    {
      path: path.join(__dirname, 'fixtures/indeed-confirmation.html'),
      expected: {
        domain: 'indeed.com',
        url: 'https://www.indeed.com/viewjob?jk=abc123def456',
        company: 'Startup Inc',
        role: 'Frontend Developer',
        location: 'Remote'
      }
    },
    {
      path: path.join(__dirname, 'fixtures/greenhouse-confirmation.html'),
      expected: {
        domain: 'greenhouse.io',
        url: 'https://boards.greenhouse.io/company/jobs/987654321',
        company: 'Growth Co',
        role: 'Product Manager',
        location: 'New York, NY'
      }
    },
    {
      path: path.join(__dirname, 'fixtures/lever-confirmation.html'),
      expected: {
        domain: 'lever.co',
        url: 'https://jobs.lever.co/company/backend-engineer-123',
        company: 'Scale Corp',
        role: 'Backend Engineer',
        location: 'Austin, TX'
      }
    },
    {
      path: path.join(__dirname, 'fixtures/workday-confirmation.html'),
      expected: {
        domain: 'workdayjobs.com',
        url: 'https://company.myworkdayjobs.com/en-US/External_Career_Site_US/job/Data-Scientist_123456',
        company: 'Analytics Inc',
        role: 'Data Scientist',
        location: 'Seattle, WA'
      }
    }
  ];
  
  let passedTests = 0;
  let totalTests = fixtures.length;
  
  fixtures.forEach(fixture => {
    try {
      const result = testScraper(fixture.path, fixture.expected);
      testResults.push(result);
      
      console.log(`📄 Testing ${result.fixture}`);
      console.log(`   Confirmation Page: ${result.isConfirmationPage ? '✅' : '❌'}`);
      console.log(`   Data Extraction: ${result.extractedData ? '✅' : '❌'}`);
      
      if (result.extractedData) {
        console.log(`   Company: ${result.extractedData.company} (expected: ${result.expectedData.company})`);
        console.log(`   Role: ${result.extractedData.role} (expected: ${result.expectedData.role})`);
        console.log(`   Location: ${result.extractedData.location} (expected: ${result.expectedData.location})`);
      }
      
      console.log(`   Result: ${result.passed ? '✅ PASSED' : '❌ FAILED'}\n`);
      
      if (result.passed) {
        passedTests++;
      }
      
    } catch (error) {
      console.error(`❌ Error testing ${fixture.path}:`, error.message);
      testResults.push({
        fixture: path.basename(fixture.path),
        error: error.message,
        passed: false
      });
    }
  });
  
  // Summary
  console.log('📊 Test Summary');
  console.log(`   Passed: ${passedTests}/${totalTests}`);
  console.log(`   Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All tests passed!');
  } else {
    console.log('⚠️  Some tests failed. Check the output above for details.');
  }
  
  return passedTests === totalTests;
}

// Run tests if this file is executed directly
if (require.main === module) {
  try {
    const success = runTests();
    process.exit(success ? 0 : 1);
  } catch (error) {
    console.error('❌ Test runner error:', error);
    process.exit(1);
  }
}

module.exports = { runTests, testScraper };


