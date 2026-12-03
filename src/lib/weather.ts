// Data handling for the app: building Open-Meteo requests, checking responses,
// and turning the forecast into "what to pack" advice. No React here, so it is
// easy to test with a fake fetch.
import type { GeoLocation, WeatherAdvice, WeatherResponse } from "../types/weather"

export const FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
export const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"

export const MAX_QUERY_LENGTH = 100

/** Wind at or above this speed (km/h) means "bring a jacket". */
export const WIND_JACKET_THRESHOLD_KMH = 20
/** A peak UV index above this means "wear sunscreen". */
export const UV_SUNSCREEN_THRESHOLD = 3

// WMO weather codes that mean rain or other wet precipitation.
const RAIN_CODES = new Set([
  51, 53, 55, // drizzle
  56, 57, // freezing drizzle
  61, 63, 65, // rain
  66, 67, // freezing rain
  80, 81, 82, // rain showers
  95, 96, 99, // thunderstorm
])

type Fetch = (url: string) => Promise<Response>

/** Trims a search box value and rejects empty or overlong input. */
export function normalizeCityQuery(raw: string): string {
  const city = raw.trim().replace(/\s+/g, " ")
  if (!city) throw new Error("Type a city name to search.")
  if (city.length > MAX_QUERY_LENGTH) {
    throw new Error(`City names are limited to ${MAX_QUERY_LENGTH} characters.`)
  }
  return city
}

export function buildGeocodingUrl(city: string): string {
  const params = new URLSearchParams({ name: city, count: "1", language: "en", format: "json" })
  return `${GEOCODING_URL}?${params}`
}

export function buildForecastUrl(latitude: number, longitude: number): string {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new Error("Latitude must be between -90 and 90.")
  }
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new Error("Longitude must be between -180 and 180.")
  }
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    current:
      "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,uv_index,apparent_temperature,precipitation,is_day",
    daily:
      "sunrise,sunset,uv_index_max,precipitation_sum,weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "1",
  })
  return `${FORECAST_URL}?${params}`
}

/** Fetches JSON and turns network failures and API errors into readable messages. */
async function getJson(url: string, what: string, fetchFn: Fetch): Promise<unknown> {
  let res: Response
  try {
    res = await fetchFn(url)
  } catch {
    throw new Error(`Couldn't reach the ${what} service. Check your connection and try again.`)
  }
  let body: unknown
  try {
    body = await res.json()
  } catch {
    throw new Error(`The ${what} service sent a response I couldn't read (HTTP ${res.status}).`)
  }
  if (!res.ok) {
    // Open-Meteo explains bad requests as { error: true, reason: "..." }.
    const reason = isRecord(body) && typeof body.reason === "string" ? `: ${body.reason}` : ""
    throw new Error(`The ${what} service returned an error (HTTP ${res.status})${reason}`)
  }
  return body
}

export async function geocodeCity(rawCity: string, fetchFn: Fetch = fetch): Promise<GeoLocation> {
  const city = normalizeCityQuery(rawCity)
  const body = await getJson(buildGeocodingUrl(city), "place search", fetchFn)
  const first = isRecord(body) && Array.isArray(body.results) ? body.results[0] : undefined
  if (!isRecord(first)) throw new Error(`No place found for "${city}".`)
  const { name, latitude, longitude, country, admin1 } = first
  if (typeof name !== "string" || typeof latitude !== "number" || typeof longitude !== "number") {
    throw new Error("The place search returned an incomplete result.")
  }
  return {
    name,
    latitude,
    longitude,
    country: typeof country === "string" ? country : "",
    admin1: typeof admin1 === "string" ? admin1 : undefined,
  }
}

export async function fetchForecast(
  latitude: number,
  longitude: number,
  fetchFn: Fetch = fetch,
): Promise<WeatherResponse> {
  const body = await getJson(buildForecastUrl(latitude, longitude), "weather", fetchFn)
  if (!isForecast(body)) throw new Error("The weather service returned incomplete data.")
  return body
}

/** Checks the fields the app reads, so a changed API fails loudly instead of rendering NaN. */
function isForecast(body: unknown): body is WeatherResponse {
  if (!isRecord(body) || !isRecord(body.current) || !isRecord(body.daily)) return false
  const { current, daily } = body
  const numbers = [
    "temperature_2m", "relative_humidity_2m", "wind_speed_10m", "weather_code",
    "apparent_temperature", "precipitation", "is_day",
  ]
  const arrays = ["sunrise", "sunset", "uv_index_max", "temperature_2m_max", "temperature_2m_min"]
  return (
    typeof current.time === "string" &&
    numbers.every((k) => typeof current[k] === "number") &&
    arrays.every((k) => Array.isArray(daily[k]) && (daily[k] as unknown[]).length > 0)
  )
}

/**
 * Turns the forecast into three yes/no calls.
 * - Umbrella: it is raining now (by weather code) or any precipitation is falling.
 * - Sunscreen: today's peak UV is above 3 and the sun is still up at the place searched.
 * - Jacket: wind is at or above 20 km/h.
 */
export function computeAdvice(weather: WeatherResponse): WeatherAdvice {
  const { current, daily } = weather
  const umbrella = RAIN_CODES.has(current.weather_code) || current.precipitation > 0
  const uv = daily.uv_index_max[0] ?? current.uv_index ?? 0
  const sunscreen = uv > UV_SUNSCREEN_THRESHOLD && current.is_day === 1
  const jacket = current.wind_speed_10m >= WIND_JACKET_THRESHOLD_KMH
  return { umbrella, sunscreen, jacket }
}

/** "2026-12-02T07:41" (local time at the place) -> "07:41", without the viewer's time zone. */
export function formatLocalTime(iso: string): string {
  return /T(\d{2}:\d{2})/.exec(iso)?.[1] ?? "--:--"
}

/** Date part of the place's local time, written out, e.g. "Wednesday, December 2, 2026". */
export function formatLocalDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  if (!y || !m || !d) return ""
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  })
}

export function weatherDescription(code: number): string {
  if (code === 0) return "Clear sky"
  if (code === 1) return "Mainly clear"
  if (code === 2) return "Partly cloudy"
  if (code === 3) return "Overcast"
  if (code <= 49) return "Foggy"
  if (code <= 55) return "Drizzle"
  if (code <= 59) return "Freezing drizzle"
  if (code <= 65) return "Rain"
  if (code <= 67) return "Freezing rain"
  if (code <= 75) return "Snow"
  if (code === 77) return "Snow grains"
  if (code <= 82) return "Rain showers"
  if (code <= 86) return "Snow showers"
  if (code === 95) return "Thunderstorm"
  if (code <= 99) return "Thunderstorm with hail"
  return "Unknown"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}
