import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import SongListItem from '../components/SongListItem';
import { Song } from '../types';

// Conditionally import DraggableFlatList only on native
let DraggableFlatList: any = null;
let RenderItemParams: any = null;
let ScaleDecorator: any = null;

if (Platform.OS !== 'web') {
  try {
    const draggableModule = require('react-native-draggable-flatlist');
    DraggableFlatList = draggableModule.default;
    RenderItemParams = draggableModule.RenderItemParams;
    ScaleDecorator = draggableModule.ScaleDecorator;
  } catch (e) {
    console.warn('react-native-draggable-flatlist not available');
  }
}

export default function QueueScreen() {
  const { queue, currentIndex, removeFromQueue, reorderQueue, setCurrentSong, play } = usePlayerStore();

  const handleRemove = (index: number) => {
    removeFromQueue(index);
  };

  const handleDragEnd = ({ from, to }: { data?: Song[]; from: number; to: number }) => {
    reorderQueue(from, to);
  };

  const handlePlaySong = (index: number) => {
    const song = queue[index];
    if (song) {
      setCurrentSong(song);
      play();
    }
  };

  if (queue.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Queue</Text>
        </View>
        <View style={styles.center}>
          <Ionicons name="list-outline" size={64} color="#ccc" />
          <Text style={styles.emptyText}>Your queue is empty</Text>
          <Text style={styles.emptySubtext}>Add songs from the home screen</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Queue</Text>
        <Text style={styles.count}>{queue.length} songs</Text>
      </View>
      {DraggableFlatList && Platform.OS !== 'web' ? (
        <DraggableFlatList
          data={queue}
          onDragEnd={handleDragEnd}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index, drag, isActive }: any) => (
            <ScaleDecorator>
              <View style={[styles.queueItem, isActive && styles.activeItem]}>
                <TouchableOpacity
                  onLongPress={drag}
                  disabled={isActive}
                  style={styles.dragHandle}
                >
                  <Ionicons name="reorder-three" size={24} color="#999" />
                </TouchableOpacity>
                <View style={styles.itemContent}>
                  <SongListItem
                    song={item}
                    onPress={() => handlePlaySong(index)}
                  />
                </View>
                <TouchableOpacity
                  onPress={() => handleRemove(index)}
                  style={styles.removeButton}
                >
                  <Ionicons name="close-circle" size={24} color="#ff4444" />
                </TouchableOpacity>
              </View>
            </ScaleDecorator>
          )}
          contentContainerStyle={styles.list}
        />
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <View style={styles.queueItem}>
              <View style={styles.itemContent}>
                <SongListItem
                  song={item}
                  onPress={() => handlePlaySong(index)}
                />
              </View>
              <TouchableOpacity
                onPress={() => handleRemove(index)}
                style={styles.removeButton}
              >
                <Ionicons name="close-circle" size={24} color="#ff4444" />
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={styles.list}
        />
      )}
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  count: {
    fontSize: 14,
    color: '#666',
  },
  list: {
    paddingBottom: 100,
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  activeItem: {
    opacity: 0.8,
  },
  dragHandle: {
    padding: 12,
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
  },
  removeButton: {
    padding: 12,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
  },
});

