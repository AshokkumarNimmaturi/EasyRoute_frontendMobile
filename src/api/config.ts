import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const V2_URL = process.env.EXPO_PUBLIC_API_V2_URL || 'http://10.10.17.64:8080/api/v2';
const V1_URL = process.env.EXPO_PUBLIC_API_V1_URL || 'http://10.10.17.64:8080/api/v1';

export const api = axios.create({
  baseURL: V2_URL,
});

export const apiV1 = axios.create({
  baseURL: V1_URL,
});

const authInterceptor = async (config: any) => {
  const token = await AsyncStorage.getItem('jwt');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

api.interceptors.request.use(authInterceptor, (error) => Promise.reject(error));
apiV1.interceptors.request.use(authInterceptor, (error) => Promise.reject(error));
