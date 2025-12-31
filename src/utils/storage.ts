import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Create async storage adapter for Zustand
// Zustand's createJSONStorage can handle async storage
const createAsyncStorage = () => {
  if (Platform.OS === 'web') {
    // Web: use localStorage (sync)
    return {
      getItem: (name: string): Promise<string | null> => {
        return new Promise((resolve) => {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              resolve(localStorage.getItem(name));
            } else {
              resolve(null);
            }
          } catch (error) {
            console.error('Error getting item from localStorage:', error);
            resolve(null);
          }
        });
      },
      setItem: (name: string, value: string): Promise<void> => {
        return new Promise((resolve) => {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              localStorage.setItem(name, value);
            }
            resolve();
          } catch (error) {
            console.error('Error setting item in localStorage:', error);
            resolve();
          }
        });
      },
      removeItem: (name: string): Promise<void> => {
        return new Promise((resolve) => {
          try {
            if (typeof window !== 'undefined' && window.localStorage) {
              localStorage.removeItem(name);
            }
            resolve();
          } catch (error) {
            console.error('Error removing item from localStorage:', error);
            resolve();
          }
        });
      },
    };
  } else {
    // Native: use AsyncStorage (async)
    return {
      getItem: (name: string): Promise<string | null> => {
        return AsyncStorage.getItem(name).catch((error) => {
          console.error('Error getting item from AsyncStorage:', error);
          return null;
        });
      },
      setItem: (name: string, value: string): Promise<void> => {
        return AsyncStorage.setItem(name, value).catch((error) => {
          console.error('Error setting item in AsyncStorage:', error);
        });
      },
      removeItem: (name: string): Promise<void> => {
        return AsyncStorage.removeItem(name).catch((error) => {
          console.error('Error removing item from AsyncStorage:', error);
        });
      },
    };
  }
};

const storage = createAsyncStorage();

export default storage;
