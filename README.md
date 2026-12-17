# Joanna-Playground
Joanna-Playground

## Private backup on one computer

Install Node.js 22.12+ and GitHub CLI. In this folder run:

    npm ci
    gh auth login --hostname github.com
    npm run setup
    npm start

Use the nextlevelcyber owner login. Setup creates or verifies a separate private Joanna-Journal-Data repository. Open http://127.0.0.1:4387 and keep the terminal running. On later visits run npm start. Wait for the backup status before closing.

Use one computer and one tab. The first start requires GitHub access. After that the local copy in ~/.joanna-journal/state.json works offline. Task changes and saved notes sync automatically. Unsaved typing is not backed up. Browser-only entries from the standalone HTML must be copied manually. The standalone file and npm run dev do not sync.

Keep the data repository private. Its history retains deleted entries. If backup pauses, check login, connectivity and remote changes. Concurrent changes require manual reconciliation. Never commit local data to this source repository.
