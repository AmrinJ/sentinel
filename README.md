# SENTINEL - SOC Triage Console

## Project Overview
SENTINEL is a dark-mode Security Operations Center (SOC) triage console prototype. It helps analysts review, filter, investigate and manage security alerts.

This project uses 500 synthetic security alerts and a local JSON Server mock API.

## Features
- Security dashboard with alert statistics.
- Alert queue with search, filters and sorting.
- Bulk alert status updates.
- Alert detail page with investigation information and timeline.
- Case management with create and update functions.
- Loading, empty and error states.
- Keyboard navigation and accessible form labels.
- Reusable React components and St`orybook documentation.

## Technologies
- React
- TypeScript
- Vite
- CSS
- JSON Server
- Vitest
- React Testing Library
- Storybook
- Playwright
- Lighthouse

## Requirements
- Node.js
- npm
- Visual Studio Code (recommended)

## Installation
Open the source folder in VS Code and run:

npm install

## Configuration
The local mock API runs at:
http://localhost:3000

The development application runs at:
http://localhost:5173

The database file is db.json in the project root.

## Run the Application

Terminal 1 - Start the mock API:

npx json-server --watch db.json --port 3000

Terminal 2 - Start the application:

npm run dev

Open http://localhost:5173

Terminal 3 - Start Storybook:

npm run storybook

Open http://localhost:6006

## Testing
Run automated tests:

npm test

The project previously passed 70 tests across 24 test files.

## Production Build
Create the production build:

npm run build

Run the production preview:

npm run preview

Keep JSON Server running for API-dependent features.

## Accessibility
- Accessible labels for search and filter controls.
- Keyboard navigation support.
- Visible focus indicators.
- Lighthouse accessibility score: 100% during the project audit.

## Troubleshooting

If alerts do not load:
Check that JSON Server is running on port 3000.

If dependencies are missing:
Run npm install.

If changes are not visible:
Restart the development server and refresh the browser.

If port 3000 is occupied:
Stop the other process using that port before restarting JSON Server.

## Data and Security Note
SENTINEL is an educational frontend prototype. It uses synthetic data and a local mock API. It does not perform real-time threat detection or provide production-grade security monitoring.

Do not enter confidential security information.

## Uninstallation
Stop the development server, JSON Server and Storybook. Close VS Code and delete the local project folder if it is no longer required.

## Project Status
Day 4: Accessibility, automated testing, production build and release packaging completed.

Day 5: Final documentation, release verification and submission.

## Author
SENTINEL - SOC Triage Console Project
