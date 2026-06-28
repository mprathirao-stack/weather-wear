import { useState, useCallback } from "react"
import type { WeatherResponse, GeoLocation, WeatherAdvice } from "../types/weather"

// WMO weather codes that indicate rain/precipitation
const RAIN_CODES = new Set([
  51, 53, 55,        // drizzle
  61, 63, 65,        // rain
  80, 81, 82,        // rain showers
  66, 67,            // freezing rain
  95, 96, 99,        // thunderstorm
])

const WIND_JACKET_THRESHOLD_KMH = 20

function computeAdvice(weather: WeatherResponse): WeatherAdvice {
  const { current, daily } = weather
  const now = new Date()

  const umbrella = RAIN_CODES.has(current.weather_code) || current.precipitation > 0

  const sunset = new Date(daily.sunset[0])
  const uvAboveThreshold = (daily.uv_index_max[0] ?? current.uv_index) > 3
  const sunscreen = uvAboveThreshold && now < sunset

  const jacket = current.wind_speed_10m >= WIND_JACKET_THRESHOLD_KMH

  return { umbrella, sunscreen, jacket }
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null)
  const [location, setLocation] = useState<GeoLocation | null>(null)
  const [advice, setAdvice] = useState<WeatherAdvice | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchWeatherForCoords = useCallback(async (lat: number, lon: number, loc: GeoLocation) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        latitude: lat.toString(),
        longitude: lon.toString(),
        current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,uv_index,apparent_temperature,precipitation,is_day",
        daily: "sunrise,sunset,uv_index_max,precipitation_sum,weather_code,temperature_2m_max,temperature_2m_min",
        timezone: "auto",
        forecast_days: "1",
      })
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
      if (!res.ok) throw new Error("Failed to fetch weather data")
      const data: WeatherResponse = await res.json()
      setWeather(data)
      setLocation(loc)
      setAdvice(computeAdvice(data))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [])

  const searchCity = useCallback(async (city: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      )
      if (!res.ok) throw new Error("Geocoding failed")
      const data = await res.json()
      if (!data.results?.length) throw new Error(`No location found for "${city}"`)
      const geo: GeoLocation = data.results[0]
      await fetchWeatherForCoords(geo.latitude, geo.longitude, geo)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
      setLoading(false)
    }
  }, [fetchWeatherForCoords])

  const fetchByGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser")
      return
    }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        const loc: GeoLocation = { name: "My Location", latitude, longitude, country: "" }
        try {
          const res = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=&latitude=${latitude}&longitude=${longitude}&count=1`
          )
          const data = await res.json()
          if (data.results?.length) {
            loc.name = data.results[0].name
            loc.country = data.results[0].country
            loc.admin1 = data.results[0].admin1
          }
        } catch { /* use default loc name */ }
        await fetchWeatherForCoords(latitude, longitude, loc)
      },
      () => {
        setError("Location access denied. Please search for a city instead.")
        setLoading(false)
      }
    )
  }, [fetchWeatherForCoords])

  return { weather, location, advice, loading, error, searchCity, fetchByGeolocation }
}
