# Telugu OCR Studio 🎯

Professional Telugu OCR (Optical Character Recognition) and Text-to-Speech application with support for PDF and image files. Built with React, Tesseract.js, and Google Cloud Text-to-Speech API.

![Telugu OCR Studio](https://img.shields.io/badge/React-18.2.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

- **Multi-format Support**: Process PDF documents and images (PNG, JPG, JPEG, WebP, GIF)
- **Advanced OCR**: Extract Telugu text with high accuracy using Tesseract.js
- **Text-to-Speech**: Convert extracted text to natural-sounding Telugu speech using Google Cloud TTS
- **Professional UI**: Modern, responsive design with smooth animations
- **Audio Controls**: Play, pause, and download generated audio
- **Multi-page PDF**: Automatic processing of multi-page PDF documents
- **Progress Tracking**: Real-time progress indicators for long operations

## 🚀 Quick Start with Podman Compose

### Prerequisites

- Podman and Podman Compose installed
- Google Cloud API key with Text-to-Speech API enabled

### Installation

1. **Clone or download the project:**
   ```bash
   cd telugu-ocr-app
   ```

2. **Build and run with Podman Compose:**
   ```bash
   podman-compose up --build
   ```

   Or use docker-compose if you prefer Docker:
   ```bash
   docker-compose up --build
   ```

3. **Access the application:**
   Open your browser and navigate to:
   ```
   http://localhost:8080
   ```

### Using the Application

1. **Set up Google Cloud API Key:**
   - Click the "Settings" button in the top right
   - Enter your Google Cloud Text-to-Speech API key
   - Select voice gender preference (Male/Female)
   - Click "Save Settings"

2. **Process Documents:**
   - Upload a PDF or image file containing Telugu text
   - Click "Extract Telugu Text" to perform OCR
   - Click "Generate Speech" to create audio
   - Use playback controls to listen or download the audio

## 🛠️ Development Setup

### Local Development (without containers)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```

## 📋 Podman Compose Commands

```bash
# Start services
podman-compose up

# Start in detached mode
podman-compose up -d

# Rebuild and start
podman-compose up --build

# Stop services
podman-compose down

# View logs
podman-compose logs -f

# Restart services
podman-compose restart
```

## 🔧 Configuration

### Environment Variables

The application stores the Google Cloud API key in browser localStorage. No server-side environment variables are required.

### Port Configuration

To change the application port, edit `docker-compose.yml`:

```yaml
ports:
  - "8080:80"  # Change 8080 to your desired port
```

## 📦 Technology Stack

- **Frontend**: React 18, Vite
- **Styling**: Tailwind CSS, Custom CSS
- **OCR**: Tesseract.js
- **PDF Processing**: PDF.js
- **TTS**: Google Cloud Text-to-Speech API
- **Icons**: Lucide React
- **Container**: Podman/Docker with Nginx

## 🎨 Design Features

- Editorial magazine-inspired aesthetic
- Custom typography (Crimson Pro + Work Sans)
- Warm color palette with orange/amber gradients
- Smooth animations and transitions
- Responsive grid layout
- Glass morphism effects

## 📝 API Setup Guide

### Getting Google Cloud Text-to-Speech API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the "Cloud Text-to-Speech API"
4. Go to "APIs & Services" > "Credentials"
5. Click "Create Credentials" > "API Key"
6. Copy the API key and paste it in the app settings

### Google Cloud TTS Pricing

- **Free tier**: 0-4 million characters per month
- After free tier: $4.00 per 1 million characters (Standard voices)
- WaveNet voices: $16.00 per 1 million characters

## 🐛 Troubleshooting

### Container won't start
```bash
# Check if port 8080 is already in use
podman ps
# Stop conflicting containers
podman stop <container-id>
```

### OCR not working
- Ensure uploaded file is clear and readable
- Telugu text should be properly formatted
- Try adjusting image quality/resolution

### TTS not generating audio
- Verify Google Cloud API key is correct
- Ensure Text-to-Speech API is enabled in Google Cloud Console
- Check browser console for error messages

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues or questions, please open an issue on the repository.

---

**Note**: This application processes all data client-side in your browser. Your Google Cloud API key is stored locally and never sent to any server except Google's TTS API.
