import { useState, useCallback } from "react"
import type { WeatherResponse, GeoLocation, WeatherAdvice } from "../types/weather"
import { computeAdvice, fetchForecast, geocodeCity } from "../lib/weather"

function message(e: unknown): string {
  return e instanceof Error ? e.message : "Something went wrong. Please try again."
}

export function useWeather() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null)
  const [location, setLocation] = useState<GeoLocation | null>(null)
  const [advice, setAdvice] = useState<WeatherAdvice | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (getLocation: () => Promise<GeoLocation>) => {
    setLoading(true)
    setError(null)
    try {
      const loc = await getLocation()
      const data = await fetchForecast(loc.latitude, loc.longitude)
      setWeather(data)
      setLocation(loc)
      setAdvice(computeAdvice(data))
    } catch (e) {
      setError(message(e))
    } finally {
      setLoading(false)
    }
  }, [])

  const searchCity = useCallback((city: string) => load(() => geocodeCity(city)), [load])

  const fetchByGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.")
      return
    }
    setLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      // Open-Meteo has no reverse geocoding, so the place is labelled by its coordinates.
      ({ coords: { latitude, longitude } }) =>
        load(async () => ({
          name: "My location",
          latitude,
          longitude,
          country: `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`,
        })),
      () => {
        setError("Location access denied. Please search for a city instead.")
        setLoading(false)
      },
    )
  }, [load])

  return { weather, location, advice, loading, error, searchCity, fetchByGeolocation }
}
