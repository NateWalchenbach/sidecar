# Budget Tracker - React Native

A React Native/Expo version of the Budget Tracker application, migrated from the original React web app.

## Features

- 📱 Native mobile interface
- 💰 Transaction tracking with automatic categorization
- 📊 Budget overview with progress tracking
- 🔍 Smart category prediction using rule-based AI
- 💾 Local data persistence with AsyncStorage
- 🎨 Modern dark theme UI

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- Expo CLI

## Remote Categorization (OpenAI + Redis)

- Expo Go app on your mobile device (for testing)

### Installation

1. Install dependencies:

```bash
npm install
```

2. Start the development server:

```bash
npm start
```

3. Scan the QR code with Expo Go app to test on your device

## Project Structure

```
src/
├── components/
│   └── ui/               # Reusable UI components
├── screens/              # App screens
├── types/                # TypeScript type definitions
├── data/                 # Static data and JSON files
├── hooks/                # Custom React hooks
├── lib/                  # Utility libraries
└── utils/                # Helper functions
```

## Key Components

### TransactionCard

Mobile-optimized transaction display with touch-friendly category selection.

### CategoryPredictor

Intelligent category suggestion system using rule-based matching and local caching.

### Home Screen

Main dashboard showing balance overview, budgets, and recent transactions.

## Differences from Web Version

- Uses React Native components instead of HTML/CSS
- Implements StyleSheet for styling instead of Tailwind classes
- Uses AsyncStorage for local data persistence
- Modal-based navigation instead of web routing
- Touch-optimized UI components

## Development

### Adding New Screens

1. Create screen component in `src/screens/`
2. Add navigation logic in `App.tsx`
3. Update types if needed

### Styling

- Uses React Native StyleSheet
- Consistent color scheme matching the original design
- Responsive layout for different screen sizes

## Building for Production

```bash
# Build for Android
expo build:android

# Build for iOS
expo build:ios
```

## Contributing

When adding new features:

1. Follow the existing file structure
2. Use TypeScript for type safety
3. Test on both iOS and Android
4. Update this README if needed

## License

MIT License - see LICENSE file for details.
