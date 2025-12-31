# JioSaavn Music Player

A React Native music streaming application built with Expo, TypeScript, and Zustand state management. This app integrates with the JioSaavn API to provide a complete music streaming experience with background playback, queue management, and offline downloads.

## Tech Stack

- **React Native (Expo)** with TypeScript
- **React Navigation v7** (Native Stack + Bottom Tabs)
- **Zustand** for state management
- **MMKV** for persistent storage
- **Expo AV** for audio playback
- **Expo File System** for offline downloads

## Features

### Core Features
- ✅ **Home Screen**: Song list with search functionality and pagination
- ✅ **Player Screen**: Full-featured player with seek bar, play/pause, next/previous controls
- ✅ **Mini Player**: Persistent mini player bar that syncs with full player
- ✅ **Queue Management**: Add, reorder, and remove songs from queue
- ✅ **Background Playback**: Music continues playing when app is minimized
- ✅ **State Synchronization**: Perfect sync between mini player and full player

### Bonus Features
- ✅ **Shuffle & Repeat Modes**: Normal, Repeat All, Repeat One, and Shuffle modes
- ✅ **Offline Downloads**: Download songs for offline listening
- ✅ **Local Queue Persistence**: Queue is saved and restored on app restart

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Android Studio (for Android development) or Xcode (for iOS development)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd jioSavanAPK
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Run on Android**
   ```bash
   npm run android
   ```

5. **Run on iOS**
   ```bash
   npm run ios
   ```

### Building APK

To build an APK for Android:

```bash
expo build:android
```

Or using EAS Build:

```bash
eas build --platform android
```

## Architecture

### Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── MiniPlayer.tsx   # Persistent mini player bar
│   ├── SearchBar.tsx    # Search input component
│   └── SongListItem.tsx # Song list item with actions
├── navigation/          # Navigation configuration
│   └── AppNavigator.tsx # Main navigation setup
├── screens/             # Screen components
│   ├── HomeScreen.tsx   # Home with search and song list
│   ├── PlayerScreen.tsx # Full player screen
│   └── QueueScreen.tsx # Queue management screen
├── services/            # Business logic services
│   ├── api.ts           # API service for JioSaavn endpoints
│   ├── audioService.ts  # Audio playback service
│   └── downloadService.ts # Offline download service
├── store/               # Zustand state management
│   ├── playerStore.ts   # Player state (queue, playback, etc.)
│   └── searchStore.ts   # Search state management
├── types/               # TypeScript type definitions
│   └── index.ts         # Shared types and interfaces
└── utils/               # Utility functions
    └── formatTime.ts    # Time formatting helper
```

### State Management

The app uses **Zustand** for state management with two main stores:

1. **Player Store** (`playerStore.ts`)
   - Manages current song, queue, playback state
   - Handles play/pause, seek, next/previous
   - Implements shuffle and repeat modes
   - Persists queue to MMKV storage

2. **Search Store** (`searchStore.ts`)
   - Manages search query and results
   - Handles pagination for search results
   - Provides loading and error states

### Audio Service

The `audioService` handles all audio playback:
- Initializes audio mode for background playback
- Loads songs from URL or local file (for downloads)
- Manages playback status updates
- Handles quality selection (prefers 320kbps)

### API Integration

The app integrates with the JioSaavn API (`https://saavn.sumit.co/`):
- Search endpoints for songs, albums, artists, playlists
- Song details and suggestions
- Artist information and their songs/albums

## Trade-offs and Design Decisions

### 1. State Management: Zustand vs Redux Toolkit
**Choice**: Zustand
**Reason**: 
- Simpler API with less boilerplate
- Better TypeScript support out of the box
- Smaller bundle size
- Easier to learn and maintain
- Sufficient for this app's complexity

### 2. Storage: MMKV vs AsyncStorage
**Choice**: MMKV
**Reason**:
- Much faster performance (synchronous operations)
- Better for frequent read/write operations (queue updates)
- Smaller storage footprint
- Native implementation

### 3. Navigation: React Navigation vs Expo Router
**Choice**: React Navigation v7
**Reason**:
- Explicit requirement from assignment
- More control over navigation structure
- Better for complex navigation patterns
- Well-established with large community

### 4. Audio Playback: Expo AV
**Choice**: Expo AV
**Reason**:
- Built-in support for background playback
- Cross-platform compatibility
- Good documentation and community support
- Handles audio session management automatically

### 5. Queue Persistence Strategy
**Decision**: Persist queue, current index, volume, and playback mode
**Reason**:
- User experience: Queue persists across app restarts
- Don't persist current song/position (starts fresh on restart)
- Balance between UX and storage efficiency

### 6. Download Quality Selection
**Decision**: Always download highest available quality (320kbps preferred)
**Reason**:
- Better audio quality for offline listening
- Storage is typically not a major constraint
- Could be enhanced with user preference in future

### 7. Background Playback Implementation
**Decision**: Use Expo AV's built-in background audio mode
**Reason**:
- Handles platform-specific requirements automatically
- Less code to maintain
- Reliable across iOS and Android

## Key Challenges Solved

### 1. Mini Player and Full Player Synchronization
- Both components read from the same Zustand store
- Real-time updates via store subscriptions
- No prop drilling or complex event systems needed

### 2. Background Playback
- Configured audio mode with `staysActiveInBackground: true`
- Audio session properly initialized on app start
- Works when app is minimized or screen is off

### 3. Queue Management with Drag & Drop
- Used `react-native-draggable-flatlist` for reordering
- Properly handles index updates when items are moved
- Maintains current song position during reordering

### 4. Repeat-One Mode
- Special handling in `next()` function to restart current song
- Visual indicator in player screen
- Seamless user experience

## Future Enhancements

- [ ] Dark mode support
- [ ] Playlist creation and management
- [ ] Recently played songs
- [ ] Favorites/Bookmarks
- [ ] Lyrics display
- [ ] Equalizer
- [ ] User preferences for download quality
- [ ] Social features (sharing songs)

## API Documentation

The app uses the JioSaavn API. For full API documentation, visit:
https://saavn.sumit.co/docs

## License

This project is created as part of a React Native intern assignment.

