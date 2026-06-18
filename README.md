# BigQuery Release Notes Monitor & Share on X

A premium, modern web application built with Python Flask and plain vanilla HTML, CSS, and JavaScript. The application fetches the official BigQuery Release Notes RSS/Atom feed, segments individual updates by type, and offers an elegant, interactive interface to view, filter, and customize updates to share directly on X (Twitter).

## Features

- **Segmented Parser**: Automatically splits combined daily release notes into separate card items (e.g. Features, Deprecations, Announcements, Changes) for precise sharing.
- **In-Memory Cache**: Implements an automatic 5-minute caching mechanism for speed, with the ability to force refresh the feed using a reload button.
- **Premium Dark Aesthetics**: Styled with high-end dark slate colors, custom gradients, dynamic glows, animations, and responsive panels (glassmorphic theme).
- **Tweet Composer**: A custom side-panel widget that provides:
  - Ready-to-go auto-generated template text with emojis, source links, and relevant hashtags.
  - Interactive circular progress indicator for Twitter's 280-character limit.
  - Active button to load composition directly into the official Twitter/X intent window.
- **Flexible Filters**: Real-time filtering by update type (Feature, Announcement, Changed, Deprecation) and text/keyword search.

## Tech Stack

- **Backend**: Python 3, Flask, Requests, BeautifulSoup4
- **Frontend**: Plain HTML5, CSS3 (Vanilla), JavaScript (ES6+), Lucide Icons (CDN)

## Running the Application

To run the application locally, follow these steps:

1. **Activate Virtual Environment**:
   ```bash
   source .venv/bin/activate
   ```

2. **Run Flask Application**:
   ```bash
   python3 app.py
   ```

3. **Open Browser**:
   Navigate to [http://127.0.0.1:5000](http://127.0.0.1:5000)

## Directory Structure

```
bq-releases-notes/
├── .venv/               # Python Virtual Environment
├── static/
│   ├── css/
│   │   └── style.css    # Responsive styles and theme tokens
│   └── js/
│       └── app.js       # Live search, filters, composer state
├── templates/
│   └── index.html       # Single-page layout template
├── app.py               # Main Flask server & XML parsing engine
└── README.md            # Documentation
```
