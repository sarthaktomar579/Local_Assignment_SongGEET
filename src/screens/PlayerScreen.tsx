import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import { formatTime } from '../utils/formatTime';

const { width } = Dimensions.get('window');

export default function PlayerScreen() {
  const navigation = useNavigation();
  const {
    currentSong,
    isPlaying,
    position,
    duration,
    playbackMode,
    togglePlayPause,
    next,
    previous,
    seekTo,
    setPlaybackMode,
  } = usePlayerStore();

  const [sliderValue, setSliderValue] = useState(0);

  useEffect(() => {
    if (duration > 0 && position >= 0) {
      const newValue = position / duration;
      if (!isNaN(newValue) && isFinite(newValue)) {
        setSliderValue(Math.max(0, Math.min(1, newValue)));
      }
    }
  }, [position, duration]);

  if (!currentSong) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>No song selected</Text>
        </View>
      </SafeAreaView>
    );
  }

  const imageUrl = currentSong.image?.find(img => img.quality === '500x500')?.url 
    || currentSong.image?.[0]?.url 
    || 'https://via.placeholder.com/400';

  const handleSeek = (value: number) => {
    const newPosition = Math.floor(value * duration);
    seekTo(newPosition);
    setSliderValue(value);
  };

  const cyclePlaybackMode = () => {
    const modes: Array<'normal' | 'repeat' | 'repeat-one' | 'shuffle'> = 
      ['normal', 'repeat', 'repeat-one', 'shuffle'];
    const currentIndex = modes.indexOf(playbackMode);
    const nextMode = modes[(currentIndex + 1) % modes.length];
    setPlaybackMode(nextMode);
  };

  const getPlaybackModeIcon = () => {
    switch (playbackMode) {
      case 'repeat':
        return 'repeat';
      case 'repeat-one':
        return 'repeat';
      case 'shuffle':
        return 'shuffle';
      default:
        return 'repeat-outline';
    }
  };

  const getPlaybackModeColor = () => {
    return playbackMode !== 'normal' ? '#1DB954' : '#000';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
          <Ionicons name="chevron-down" size={32} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Now Playing</Text>
        <TouchableOpacity onPress={cyclePlaybackMode} style={styles.modeButton}>
          <Ionicons 
            name={getPlaybackModeIcon()} 
            size={24} 
            color={getPlaybackModeColor()} 
          />
          {playbackMode === 'repeat-one' && (
            <Text style={[styles.repeatOneIndicator, { color: getPlaybackModeColor() }]}>1</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Image source={{ uri: imageUrl }} style={styles.albumArt} />
        
        <View style={styles.songInfo}>
          <Text style={styles.songTitle} numberOfLines={2}>
            {currentSong.name}
          </Text>
          <Text style={styles.artistName} numberOfLines={1}>
            {currentSong.artists.primary.map(a => a.name).join(', ')}
          </Text>
          {currentSong.album?.name && (
            <Text style={styles.albumName} numberOfLines={1}>
              {currentSong.album.name}
            </Text>
          )}
        </View>

        <View style={styles.progressContainer}>
          <Slider
            value={sliderValue}
            onValueChange={(value) => {
              setSliderValue(value);
            }}
            onSlidingComplete={handleSeek}
            minimumValue={0}
            maximumValue={1}
            minimumTrackTintColor="#1DB954"
            maximumTrackTintColor="#e0e0e0"
            thumbTintColor="#1DB954"
            style={styles.slider}
          />
          <View style={styles.timeContainer}>
            <Text style={styles.time}>{formatTime(position)}</Text>
            <Text style={styles.time}>{formatTime(duration)}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity onPress={previous} style={styles.controlButton}>
            <Ionicons name="play-skip-back" size={32} color="#000" />
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={togglePlayPause}
            style={styles.playButton}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={48}
              color="#fff"
            />
          </TouchableOpacity>
          
          <TouchableOpacity onPress={next} style={styles.controlButton}>
            <Ionicons name="play-skip-forward" size={32} color="#000" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
  },
  modeButton: {
    padding: 8,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatOneIndicator: {
    position: 'absolute',
    fontSize: 10,
    fontWeight: 'bold',
    top: 2,
    right: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  albumArt: {
    width: width - 48,
    height: width - 48,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 40,
    backgroundColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  songInfo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  songTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.5,
  },
  artistName: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 6,
    fontWeight: '500',
  },
  albumName: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    fontWeight: '400',
  },
  progressContainer: {
    marginBottom: 32,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: -8,
  },
  time: {
    fontSize: 12,
    color: '#999',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 32,
  },
  controlButton: {
    padding: 8,
  },
  playButton: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1DB954',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1DB954',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});

