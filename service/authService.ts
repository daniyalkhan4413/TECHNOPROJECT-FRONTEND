import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://daniyal4413.pythonanywhere.com/api/token/refresh/";

export const refreshAccessToken = async () => {
  const refreshToken = await AsyncStorage.getItem("refreshToken");
  if (!refreshToken) throw new Error("No refresh token found");

  const response = await axios.post(API_URL, { refresh: refreshToken });
  const { access } = response.data;
  await AsyncStorage.setItem("accessToken", access);
  return access;
};





