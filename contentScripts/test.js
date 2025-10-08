// Test content script for localhost
console.log('Test content script loaded on:', window.location.href);

// Check if we're on a test page
if (window.location.href.includes('localhost:8000')) {
  console.log('Running on localhost test server');
  
  // Simple test to verify extension is working
  if (typeof chrome !== 'undefined' && chrome.runtime) {
    console.log('✅ Chrome extension API is available');
    console.log('Extension ID:', chrome.runtime.id);
    
    // Test message to background script
    chrome.runtime.sendMessage({ type: 'TEST_MESSAGE' }, (response) => {
      if (response) {
        console.log('✅ Background script is responding');
      } else {
        console.log('⚠️ Background script not responding');
      }
    });
  } else {
    console.log('❌ Chrome extension API is not available');
  }
  
  // Check for application confirmation text
  const pageText = document.body.textContent;
  const confirmationKeywords = [
    'application submitted',
    'application sent',
    'thank you for applying',
    'successfully applied',
    'application complete'
  ];
  
  const hasConfirmation = confirmationKeywords.some(keyword => 
    pageText.toLowerCase().includes(keyword)
  );
  
  if (hasConfirmation) {
    console.log('✅ Application confirmation text detected');
    
    // Try to extract job data
    const jobData = {
      company: 'Test Company',
      role: 'Test Role',
      location: 'Test Location',
      source: 'localhost',
      ats: 'Test',
      jobUrl: window.location.href,
      jobId: 'test123',
      appliedDate: new Date().toISOString(),
      status: 'Applied',
      notes: 'Test application from localhost',
      resumeVersion: 'v1.0',
      uniqueKey: 'test_' + Date.now()
    };
    
    console.log('Sending test job data:', jobData);
    
    // Send to background script
    chrome.runtime.sendMessage({
      type: 'JOB_APPLICATION_DETECTED',
      data: jobData
    }, (response) => {
      if (response) {
        console.log('✅ Job data sent successfully');
      } else {
        console.log('⚠️ Failed to send job data');
      }
    });
  } else {
    console.log('ℹ️ No application confirmation text found');
  }
}
