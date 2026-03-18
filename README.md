# Gemini Bulk Delete Extension

## Overview

Gemini Bulk Delete is a browser extension designed to help users efficiently delete multiple items (such as messages, files, or other content) in bulk from supported web applications. The extension streamlines repetitive deletion tasks, saving time and reducing manual effort.

## Features

- Bulk selection and deletion of items
- User-friendly popup interface
- Works seamlessly with supported web pages
- Customizable settings

## Installation (Firefox)

> This extension currently targets **Firefox**. Chrome support is not available yet.

1. Download or clone this repository.
2. Open Firefox and go to `about:debugging`.
3. Click **This Firefox**.
4. Click **Load Temporary Add-on...**.
5. Select any file inside this project directory (for example, `manifest.json`).

The extension will stay installed until Firefox is restarted.

### Optional: Private browsing testing

By default, extensions do not run in private windows. To enable this:

1. Open `about:addons`.
2. Open this extension's details page.
3. Enable **Run in Private Windows**.

## Usage

- Click the Gemini Bulk Delete icon in your browser toolbar.
- Use the popup to select and delete items in bulk.
- Follow on-screen instructions for supported sites.

## Project Structure

- `manifest.json`: Extension manifest file
- `popup.html`, `popup.css`, `popup.js`: Popup UI and logic
- `assets/`: Images and other assets
- `scripts/content.js`: Content script injected into web pages

## Contributing

Contributions are welcome! Please open issues or submit pull requests for bug fixes, features, or improvements.

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

## Disclaimer

This extension is not affiliated with Google Gemini or any other third-party service. Use at your own risk.
