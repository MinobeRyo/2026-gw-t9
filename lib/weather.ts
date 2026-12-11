export async function getWeather(
  latitude: number,
  longitude: number
) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("天気情報の取得に失敗しました");
  }

  const data = await response.json();

  return {
    temperature: data.current.temperature_2m,
    weatherCode: data.current.weather_code,
    weather: getWeatherText(data.current.weather_code),
  };
}

// 天気コードを日本語に変換
function getWeatherText(code: number): string {
  if (code === 0) return "晴れ";
  if (code >= 1 && code <= 3) return "曇り";
  if (code === 45 || code === 48) return "霧";
  if (code >= 51 && code <= 67) return "雨";
  if (code >= 71 && code <= 77) return "雪";
  if (code >= 80 && code <= 82) return "雨";
  if (code === 85 || code === 86) return "雪";
  if (code >= 95 && code <= 99) return "雷雨";

  return "不明";
}