import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSearchStore } from '../store/searchStore';
import { usePlayerStore } from '../store/playerStore';
import SearchBar from '../components/SearchBar';
import SongListItem from '../components/SongListItem';
import { apiService } from '../services/api';
import { Song, Artist, Album } from '../types';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.4;

type TabType = 'suggested' | 'songs' | 'artists' | 'albums';

export default function HomeScreen() {
  const { results, isLoading, search, query } = useSearchStore();
  const { setQueue, currentSong, queue, recentlyPlayed: storeRecentlyPlayed } = usePlayerStore();
  const [activeTab, setActiveTab] = useState<TabType>('suggested');
  const [refreshing, setRefreshing] = useState(false);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Song[]>([]);
  const [popularArtists, setPopularArtists] = useState<Artist[]>([]);
  const [mostPlayed, setMostPlayed] = useState<Song[]>([]);
  const [popularSongs, setPopularSongs] = useState<Song[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [artistsList, setArtistsList] = useState<Artist[]>(popularArtists);
  const [artistsLoading, setArtistsLoading] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  // Subscribe to recently played changes
  useEffect(() => {
    const unsubscribe = usePlayerStore.subscribe(
      (state) => state.recentlyPlayed,
      (recentlyPlayed) => {
        if (recentlyPlayed.length > 0) {
          setRecentlyPlayed(recentlyPlayed.slice(0, 6));
        }
      }
    );
    return unsubscribe;
  }, []);

  const loadInitialData = async () => {
    try {
      setLoadingInitial(true);
      
      // Load popular songs for "Suggested" tab
      const songsResponse = await apiService.searchSongs('hindi', 1, 20);
      if (songsResponse.status === 'SUCCESS' && songsResponse.data?.results) {
        const songs = songsResponse.data.results as Song[];
        setPopularSongs(songs.slice(0, 20));
        setMostPlayed(songs.slice(0, 6));
      }

      // Load artists
      try {
        const artistsResponse = await apiService.searchArtists('arijit');
        if (artistsResponse.status === 'SUCCESS' && artistsResponse.data?.results) {
          const artists = artistsResponse.data.results as Artist[];
          setPopularArtists(artists.slice(0, 6));
          setArtistsList(artists);
        }
      } catch (e) {
        // If artist search fails, create placeholder artists from songs
        if (popularSongs.length > 0) {
          const uniqueArtists = new Map<string, Artist>();
          popularSongs.forEach(song => {
            song.artists.primary.forEach(artist => {
              if (!uniqueArtists.has(artist.name)) {
                // Try to find best image from all songs by this artist
                const artistSongs = popularSongs.filter(s => 
                  s.artists.primary.some(a => a.name === artist.name)
                );
                const bestImage = artistSongs
                  .map(s => s.image)
                  .find(img => img && img.length > 0) || song.image || [];
                
                uniqueArtists.set(artist.name, {
                  id: artist.id || artist.name,
                  name: artist.name,
                  image: bestImage,
                });
              }
            });
          });
          const artistArray = Array.from(uniqueArtists.values());
          setPopularArtists(artistArray.slice(0, 6));
          setArtistsList(artistArray);
        }
      }

      // Get recently played from player store
      if (storeRecentlyPlayed.length > 0) {
        setRecentlyPlayed(storeRecentlyPlayed.slice(0, 6));
      }
    } catch (error) {
      console.error('Error loading initial data:', error);
    } finally {
      setLoadingInitial(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const handlePlayAll = (songs: Song[]) => {
    if (songs.length > 0) {
      setQueue(songs, 0);
    }
  };

  const renderSectionHeader = (title: string, onSeeAll?: () => void) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderSongCard = (song: Song, index: number) => {
    const imageUrl = song.image?.find(img => img.quality === '500x500')?.url 
      || song.image?.find(img => img.quality === '150x150')?.url 
      || song.image?.[0]?.url 
      || 'https://via.placeholder.com/150';

    return (
      <TouchableOpacity
        key={song.id}
        style={[styles.songCard, { marginLeft: index === 0 ? 16 : 12 }]}
        onPress={() => handlePlayAll([song])}
      >
        <Image source={{ uri: imageUrl }} style={styles.songCardImage} />
        <Text style={styles.songCardTitle} numberOfLines={1}>
          {song.name}
        </Text>
        <Text style={styles.songCardArtist} numberOfLines={1}>
          {song.artists.primary.map(a => a.name).join(', ')}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderArtistCard = (artist: Artist, index: number) => {
    const imageUrl = artist.image?.find(img => img.quality === '500x500')?.url 
      || artist.image?.find(img => img.quality === '150x150')?.url 
      || artist.image?.find(img => img.quality === '50x50')?.url
      || artist.image?.[0]?.url 
      || 'https://via.placeholder.com/150';

    return (
      <TouchableOpacity
        key={artist.id || artist.name}
        style={[styles.artistCard, { marginLeft: index === 0 ? 16 : 12 }]}
        onPress={async () => {
          // Search for artist songs and switch to Songs tab
          await search(artist.name, true);
          setActiveTab('songs');
        }}
      >
        <Image 
          source={{ uri: imageUrl }} 
          style={styles.artistImage}
          onError={() => console.log('Image load error for:', artist.name)}
        />
        <Text style={styles.artistName} numberOfLines={1}>
          {artist.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderSuggestedTab = () => (
    <ScrollView
      style={styles.tabContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#1DB954" />
      }
    >
      {loadingInitial ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1DB954" />
        </View>
      ) : (
        <>
          {recentlyPlayed.length > 0 && (
            <>
              {renderSectionHeader('Recently Played')}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                {recentlyPlayed.map((song, index) => renderSongCard(song, index))}
              </ScrollView>
            </>
          )}

          {popularArtists.length > 0 && (
            <>
              {renderSectionHeader('Artists')}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                {popularArtists.map((artist, index) => renderArtistCard(artist, index))}
              </ScrollView>
            </>
          )}

          {mostPlayed.length > 0 && (
            <>
              {renderSectionHeader('Most Played')}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                {mostPlayed.map((song, index) => renderSongCard(song, index))}
              </ScrollView>
            </>
          )}

          {popularSongs.length === 0 && (
            <View style={styles.center}>
              <Ionicons name="musical-notes-outline" size={64} color="#ccc" style={{ marginBottom: 16 }} />
              <Text style={styles.emptyText}>No songs available</Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );

  const renderSongsTab = () => {
    const displaySongs = query.trim() ? results : popularSongs;
    const showLoading = (query.trim() ? isLoading : loadingInitial) && displaySongs.length === 0;

    return (
      <View style={styles.tabContent}>
        <SearchBar />
        {displaySongs.length > 0 && (
          <View style={styles.songsHeader}>
            <Text style={styles.songsCount}>{displaySongs.length} songs</Text>
            <TouchableOpacity>
              <View style={styles.sortButton}>
                <Text style={styles.sortText}>Ascending</Text>
                <Ionicons name="swap-vertical" size={16} color="#1DB954" />
              </View>
            </TouchableOpacity>
          </View>
        )}
        {showLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1DB954" />
          </View>
        ) : displaySongs.length > 0 ? (
          <FlatList
            data={displaySongs}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <SongListItem song={item} />}
            contentContainerStyle={styles.list}
          />
        ) : (
          <View style={styles.center}>
            <Ionicons name="musical-notes-outline" size={64} color="#ccc" style={{ marginBottom: 16 }} />
            <Text style={styles.emptyText}>
              {query.trim() ? 'No songs found' : 'Search for songs to get started'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  useEffect(() => {
    if (activeTab === 'artists' && artistsList.length === 0 && !artistsLoading) {
      loadArtists();
    }
  }, [activeTab]);

  const loadArtists = async () => {
    if (artistsLoading) return;
    
    try {
      setArtistsLoading(true);
      const artistTerms = ['arijit', 'atif', 'shreya', 'neha', 'honey', 'kumar'];
      
      for (const term of artistTerms) {
        try {
          const response = await apiService.searchArtists(term);
          if (response.status === 'SUCCESS' && response.data?.results) {
            const artists = response.data.results as Artist[];
            if (artists.length > 0) {
              setArtistsList(artists);
              setArtistsLoading(false);
              return;
            }
          }
        } catch (e) {
          continue;
        }
      }

      // If API fails, extract artists from songs
      if (popularSongs.length > 0) {
        const uniqueArtists = new Map<string, Artist>();
        popularSongs.forEach(song => {
          song.artists.primary.forEach(artist => {
            if (!uniqueArtists.has(artist.name)) {
              uniqueArtists.set(artist.name, {
                id: artist.id || '',
                name: artist.name,
                image: song.image,
              });
            }
          });
        });
        setArtistsList(Array.from(uniqueArtists.values()));
      }
    } catch (error) {
      console.error('Error loading artists:', error);
    } finally {
      setArtistsLoading(false);
    }
  };

  const renderArtistsTab = () => {
    return (
      <View style={styles.tabContent}>
        <SearchBar />
        {artistsLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#1DB954" />
          </View>
        ) : artistsList.length > 0 ? (
          <FlatList
            data={artistsList}
            numColumns={2}
            keyExtractor={(item) => item.id || item.name}
            renderItem={({ item, index }) => {
              const imageUrl = item.image?.find(img => img.quality === '500x500')?.url 
                || item.image?.find(img => img.quality === '150x150')?.url 
                || item.image?.find(img => img.quality === '50x50')?.url
                || item.image?.[0]?.url 
                || 'https://via.placeholder.com/150';
              
              return (
                <View style={[styles.artistListItem, { marginLeft: index % 2 === 0 ? 16 : 8 }]}>
                  <TouchableOpacity
                    style={styles.artistCard}
                    onPress={async () => {
                      await search(item.name, true);
                      setActiveTab('songs');
                    }}
                  >
                    <Image 
                      source={{ uri: imageUrl }} 
                      style={styles.artistImage}
                      onError={() => console.log('Image load error for:', item.name)}
                    />
                    <Text style={styles.artistName} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
            contentContainerStyle={styles.list}
          />
        ) : (
          <View style={styles.center}>
            <Ionicons name="person-outline" size={64} color="#ccc" style={{ marginBottom: 16 }} />
            <Text style={styles.emptyText}>No artists found</Text>
          </View>
        )}
      </View>
    );
  };

  const renderAlbumsTab = () => (
    <View style={styles.tabContent}>
      <SearchBar />
      <View style={styles.center}>
        <Ionicons name="disc-outline" size={64} color="#ccc" style={{ marginBottom: 16 }} />
        <Text style={styles.emptyText}>Albums coming soon</Text>
      </View>
    </View>
  );

  const tabs: { key: TabType; label: string }[] = [
    { key: 'suggested', label: 'Suggested' },
    { key: 'songs', label: 'Songs' },
    { key: 'artists', label: 'Artists' },
    { key: 'albums', label: 'Albums' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="musical-notes" size={24} color="#1DB954" />
          <Text style={styles.appTitle}>Songगीत</Text>
        </View>
        <TouchableOpacity onPress={() => search('', true)}>
          <Ionicons name="search" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, activeTab === tab.key && styles.activeTab]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {activeTab === 'suggested' && renderSuggestedTab()}
      {activeTab === 'songs' && renderSongsTab()}
      {activeTab === 'artists' && renderArtistsTab()}
      {activeTab === 'albums' && renderAlbumsTab()}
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
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tabs: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 16,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#1DB954',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#1DB954',
    fontWeight: '700',
  },
  tabContent: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000',
  },
  seeAll: {
    fontSize: 14,
    color: '#1DB954',
    fontWeight: '600',
  },
  horizontalScroll: {
    marginVertical: 8,
  },
  songCard: {
    width: CARD_WIDTH,
    marginRight: 12,
  },
  songCardImage: {
    width: '100%',
    height: CARD_WIDTH,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  songCardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
    marginTop: 8,
  },
  songCardArtist: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  artistCard: {
    width: 100,
    alignItems: 'center',
    marginRight: 12,
  },
  artistImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f0f0f0',
  },
  artistName: {
    fontSize: 12,
    color: '#000',
    marginTop: 8,
    textAlign: 'center',
  },
  artistListItem: {
    flex: 1,
    maxWidth: '50%',
    marginBottom: 16,
  },
  list: {
    paddingBottom: 100,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  songsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  songsCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: {
    fontSize: 14,
    color: '#1DB954',
    fontWeight: '600',
  },
});
