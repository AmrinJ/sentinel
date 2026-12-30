# CHANGELOG

All notable changes to the SENTINEL SOC Triage Console project are documented here.

## [1.0.0] - 2026-12-28

### Added
- Dark-mode SOC triage console interface.
- Dashboard with security alert statistics.
- Alert queue with 500 synthetic alerts.
- Search, filtering and sorting functionality.
- Bulk alert status updates.
- Alert detail page with investigation information.
- Case management with create and update functionality.
- Analyst workload and recent activity sections.
- Reusable React and TypeScript components.
- Storybook component documentation.

### Improved
- Accessible labels for search and filter controls.
- Keyboard navigation and visible focus indicators.
- Loading, empty and error states.
- API error handling and data persistence.

### Testing
- Configured Vitest and React Testing Library.
- Added component and Storybook tests.
- Passed 70 automated tests across 24 test files.
- Achieved 100% Lighthouse accessibility score during audit.
- Verified successful production build.

### Release
- Generated optimized production build.
- Created production release folder.
- Packaged production assets into ZIP archive.
- Added project installation and usage documentation.

### Notes
- Uses synthetic security data.
- Uses JSON Server as a local mock API.
- Not intended for production security monitoring.
