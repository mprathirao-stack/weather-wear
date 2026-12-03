export interface CurrentWeather {
  /** Local time at the place, e.g. "2026-12-02T14:15" */
  time: string
  temperature_2m: number
  relative_humidity_2m: number
  wind_speed_10m: number
  weather_code: number
  uv_index: number
  apparent_temperature: number
  precipitation: number
  is_day: number
}

export interface DailyWeather {
  sunrise: string[]
  sunset: string[]
  uv_index_max: number[]
  precipitation_sum: number[]
  weather_code: number[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
}

export interface WeatherResponse {
  current: CurrentWeather
  daily: DailyWeather
  timezone: string
  latitude: number
  longitude: number
}

export interface GeoLocation {
  name: string
  latitude: number
  longitude: number
  country: string
  admin1?: string
}

export interface WeatherAdvice {
  umbrella: boolean
  sunscreen: boolean
  jacket: boolean
}
