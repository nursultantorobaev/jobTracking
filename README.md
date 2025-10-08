# Job Application Tracker

A Chrome MV3 extension that automatically tracks job applications by scraping confirmation pages from popular job sites and logging them to Google Sheets.

## Features

- **Automatic Detection**: Monitors job application confirmation pages on major job sites
- **Google Sheets Integration**: Logs applications directly to your Google Sheet
- **Deduplication**: Prevents duplicate entries with smart caching
- **Multiple ATS Support**: Works with LinkedIn, Indeed, Glassdoor, Greenhouse, Lever, and Workday
- **Resilient Scraping**: Uses multiple fallback strategies for reliable data extraction
- **Privacy Focused**: Only collects job-related data, no personal information

## Supported Sites

- **LinkedIn** (linkedin.com)
- **Indeed** (indeed.com)
- **Glassdoor** (glassdoor.com)
- **Greenhouse** (boards.greenhouse.io)
- **Lever** (jobs.lever.co)
- **Workday** (*.workdayjobs.com, *.myworkdayjobs.com)

## Installation

### 1. Load the Extension

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension directory
5. The extension should now appear in your extensions list

### 2. Set Up Google Sheets Integration

#### Option A: Apps Script (Recommended)

1. **Create a Google Apps Script project:**
   - Go to [script.google.com](https://script.google.com)
   - Click "New Project"
   - Replace the default code with the contents of `apps-script/Code.gs`
   - Update the `SPREADSHEET_ID` constant with your Google Sheets ID

2. **Deploy as a web app:**
   - Click "Deploy" → "New deployment"
   - Choose "Web app" as the type
   - Set "Execute as" to "Me"
   - Set "Who has access" to "Anyone"
   - Click "Deploy"
   - Copy the web app URL

3. **Configure the extension:**
   - Click the extension icon in Chrome
   - Click "Settings"
   - Paste your Apps Script URL in the "Apps Script Web App URL" field
   - Click "Save Settings"

#### Option B: Google Sheets API (Advanced)

1. **Set up OAuth credentials:**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project or select existing one
   - Enable Google Sheets API
   - Create OAuth 2.0 credentials
   - Add your extension ID to authorized origins

2. **Configure the extension:**
   - Enter your Google Sheets ID in the settings
   - Complete OAuth flow when prompted

### 3. Configure Settings

Open the extension options page to configure:

- **Integration Method**: Choose between Apps Script or OAuth
- **Sheet Name**: Name of the sheet tab (default: "Job Applications")
- **Resume Version**: Version identifier for your resume
- **Enabled Domains**: Toggle which job sites to monitor

## Usage

1. **Apply to jobs** on supported sites as usual
2. **Automatic tracking**: The extension detects application confirmations and logs them
3. **View applications**: Click the extension icon to see recent applications
4. **Access your sheet**: Click "View Sheet" to open your Google Sheet

## Data Collected

The extension collects the following information for each application:

- **Applied Date**: When the application was submitted
- **Company**: Company name
- **Role**: Job title/position
- **Location**: Job location
- **Source**: Job site domain
- **ATS**: Applicant Tracking System used
- **Job URL**: Link to the job posting
- **Job ID**: Unique identifier (when available)
- **Status**: Application status (default: "Applied")
- **Notes**: Additional notes (empty by default)
- **Resume Version**: Version of resume used
- **Unique Key**: Hash for deduplication

## Privacy & Security

- **No personal data**: Only job-related information is collected
- **Local storage**: Application cache is stored locally in your browser
- **No keystroke logging**: The extension only reads page content
- **Secure transmission**: Data is sent securely to your Google Sheet
- **No third-party access**: All data goes directly to your Google account

## Development

### Project Structure

```
jobTracking/
├── manifest.json              # Extension manifest
├── background.js              # Service worker
├── options.html/js            # Settings page
├── popup.html/js              # Extension popup
├── utils/
│   └── scraper.js             # Shared scraper utilities
├── contentScripts/
│   ├── linkedin.js            # LinkedIn scraper
│   ├── indeed.js              # Indeed scraper
│   ├── glassdoor.js           # Glassdoor scraper
│   ├── greenhouse.js          # Greenhouse scraper
│   ├── lever.js               # Lever scraper
│   └── workday.js             # Workday scraper
├── apps-script/
│   └── Code.gs                # Google Apps Script code
├── test/
│   ├── fixtures/              # HTML test fixtures
│   └── scraper.test.js        # Test harness
└── icons/                     # Extension icons
```

### Running Tests

1. Install dependencies:
   ```bash
   npm install jsdom
   ```

2. Run the test suite:
   ```bash
   node test/scraper.test.js
   ```

### Building Icons

The extension includes an SVG icon that should be converted to PNG formats:

- 16x16px for the extension toolbar
- 48x48px for the extension management page
- 128x128px for the Chrome Web Store

Use a tool like Inkscape or online converters to generate the PNG files.

## Troubleshooting

### Extension Not Working

1. **Check permissions**: Ensure the extension has access to the job sites
2. **Verify configuration**: Make sure your Apps Script URL or Sheets ID is correct
3. **Check console**: Open Developer Tools to see any error messages
4. **Test connection**: Use the "Test Connection" button in settings

### Applications Not Being Logged

1. **Check site support**: Ensure the job site is supported and enabled
2. **Verify confirmation page**: Make sure you're on an application confirmation page
3. **Check selectors**: The site may have updated their HTML structure
4. **Review logs**: Check the browser console for scraping errors

### Google Sheets Issues

1. **Apps Script errors**: Check the Apps Script execution logs
2. **Permissions**: Ensure the script has access to your Google Sheet
3. **Sheet format**: Verify the sheet has the correct headers
4. **Rate limits**: Google Sheets has API rate limits

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and feature requests, please create an issue on the GitHub repository.

## Changelog

### v1.0.0
- Initial release
- Support for major job sites
- Google Sheets integration
- Deduplication system
- Modern Chrome MV3 architecture


