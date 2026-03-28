# Hollywood Cut - Jazz & Western Edition

Cinematic image generation powered by Gemini.

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+)
- [Gemini API Key](https://aistudio.google.com/app/apikey)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/zijunx/hollywood-cut.git
   cd hollywood-cut
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env` and add your API key:
   ```bash
   cp .env.example .env
   ```
   Edit `.env`:
   ```bash
   VITE_GEMINI_API_KEY=your_actual_api_key
   ```

4. Start development server:
   ```bash
   npm run dev
   ```

## 🛠 Features

- **Personalized Cinematic Shots**: Upload a face reference to get 100% accurate facial reconstruction in movie scenes.
- **Dynamic Backgrounds**: Background style changes based on the movie name input.
- **Magic Edit**: In-place image editing using natural language prompts.
- **BYOEK (Bring Your Own API Key)**: Users can enter their key directly in the UI if not set in environment.

## 🚢 Deployment

### GitHub Pages

This project is configured with GitHub Actions to automatically deploy to GitHub Pages on every push to the `main` branch.

1. Create the repository on GitHub.
2. Push your code to the `main` branch.
3. Enable "GitHub Pages" in repository settings (Set source to "GitHub Actions").

## 🔒 Security & Privacy

- **No Hardcoded Keys**: This project is built to ensure no API keys are hardcoded in the source code.
- **Environment Variables**: Sensitive keys are managed via `.env` files (ignored by Git) or user input in the browser.
- **Local Storage**: For your convenience, API keys can be saved in your browser's local storage for future sessions.

## 📜 License

MIT
