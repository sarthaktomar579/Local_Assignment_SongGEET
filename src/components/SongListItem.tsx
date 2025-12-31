import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Song } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { downloadService } from '../services/downloadService';

interface SongListItemProps {
  song: Song;
  onPress?: () => void;
}

export default function SongListItem({ song, onPress }: SongListItemProps) {
  const { currentSong, addToQueue, setCurrentSong, play, toggleFavorite, isFavorite } = usePlayerStore();
  const isCurrentSong = currentSong?.id === song.id;
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [isFav, setIsFav] = useState(false);

  React.useEffect(() => {
    setIsFav(isFavorite(song.id));
  }, [song.id]);

  React.useEffect(() => {
    downloadService.isDownloaded(song.id).then(setIsDownloaded);
  }, [song.id]);

  const imageUrl = song.image?.find(img => img.quality === '500x500')?.url 
    || song.image?.find(img => img.quality === '150x150')?.url 
    || song.image?.[0]?.url 
    || 'https://via.placeholder.com/60';

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      setCurrentSong(song);
      play();
    }
  };

  const handleAddToQueue = () => {
    addToQueue(song);
  };

  const handleDownload = async () => {
    if (isDownloaded) {
      Alert.alert(
        'Delete Download',
        'Are you sure you want to delete this downloaded song?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await downloadService.deleteDownload(song.id);
              } catch (error) {
                Alert.alert('Error', 'Failed to delete download');
              }
            },
          },
        ]
      );
    } else {
      try {
        setIsDownloading(true);
        await downloadService.downloadSong(song);
        Alert.alert('Success', 'Song downloaded successfully');
      } catch (error) {
        Alert.alert('Error', 'Failed to download song');
      } finally {
        setIsDownloading(false);
      }
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <TouchableOpacity
      style={[styles.container, isCurrentSong && styles.currentSong]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Image source={{ uri: imageUrl }} style={styles.image} />
      <View style={styles.info}>
        <Text style={[styles.title, isCurrentSong && styles.currentTitle]} numberOfLines={1}>
          {song.name}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {song.artists.primary.map(a => a.name).join(', ')}
          {song.album?.name && ` • ${song.album.name}`}
        </Text>
      </View>
      <View style={styles.actions}>
        {song.duration && (
          <Text style={styles.duration}>
            {formatDuration(song.duration)}
          </Text>
        )}
        <TouchableOpacity
          style={styles.favoriteButton}
          onPress={(e) => {
            e.stopPropagation();
            toggleFavorite(song);
            setIsFav(!isFav);
          }}
        >
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={24}
            color={isFav ? '#1DB954' : '#666'}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.addButton}
          onPress={(e) => {
            e.stopPropagation();
            handleAddToQueue();
          }}
        >
          <Ionicons name="add-circle-outline" size={24} color="#1DB954" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.downloadButton}
          onPress={(e) => {
            e.stopPropagation();
            handleDownload();
          }}
          disabled={isDownloading}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color="#1DB954" />
          ) : (
            <Ionicons
              name={isDownloaded ? 'checkmark-circle' : 'download-outline'}
              size={24}
              color={isDownloaded ? '#1DB954' : '#666'}
            />
          )}
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  currentSong: {
    backgroundColor: '#f0fdf4',
    borderLeftWidth: 3,
    borderLeftColor: '#1DB954',
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 10,
    marginRight: 14,
    backgroundColor: '#f0f0f0',
  },
  info: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 5,
    letterSpacing: -0.2,
  },
  currentTitle: {
    color: '#1DB954',
    fontWeight: '700',
  },
  artist: {
    fontSize: 13,
    color: '#666',
    fontWeight: '400',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  duration: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
    minWidth: 40,
    textAlign: 'right',
  },
  favoriteButton: {
    padding: 6,
  },
  addButton: {
    padding: 6,
  },
  downloadButton: {
    padding: 6,
  },
});

