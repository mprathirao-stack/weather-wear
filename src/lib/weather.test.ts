import { describe, expect, test } from "bun:test"
import type { WeatherResponse } from "../types/weather"
import {
  buildForecastUrl,
  buildGeocodingUrl,
  computeAdvice,
  fetchForecast,
  formatLocalDate,
  formatLocalTime,
  geocodeCity,
  normalizeCityQuery,
  weatherDescription,
} from "./weather"

// A made-up forecast in the shape Open-Meteo returns. Tests override what they need.
function forecast(
  current: Partial<WeatherResponse["current"]> = {},
  daily: Partial<WeatherResponse["daily"]> = {},
): WeatherResponse {
  return {
    latitude: 0,
    longitude: 0,
    timezone: "UTC",
    current: {
      time: "2026-06-01T12:00",
      temperature_2m: 18,
      relative_humidity_2m: 50,
      wind_speed_10m: 5,
      weather_code: 0,
      uv_index: 1,
      apparent_temperature: 18,
      precipitation: 0,
      is_day: 1,
      ...current,
    },
    daily: {
      sunrise: ["2026-06-01T06:00"],
      sunset: ["2026-06-01T20:00"],
      uv_index_max: [2],
      precipitation_sum: [0],
      weather_code: [0],
      temperature_2m_max: [22],
      temperature_2m_min: [12],
      ...daily,
    },
  }
}

// A fake fetch that records the URL it was called with and answers with `body`.
function fakeFetch(body: unknown, status = 200) {
  const calls: string[] = []
  const fn = async (url: string) => {
    calls.push(url)
    return new Response(JSON.stringify(body), { status })
  }
  return { fn, calls }
}

describe("normalizeCityQuery", () => {
  test("trims and collapses spaces", () => {
    expect(normalizeCityQuery("  New   York ")).toBe("New York")
  })
  test("rejects empty input", () => {
    expect(() => normalizeCityQuery("   ")).toThrow("Type a city name")
  })
  test("rejects overlong input", () => {
    expect(() => normalizeCityQuery("a".repeat(101))).toThrow("100 characters")
  })
})

describe("request URLs", () => {
  test("geocoding URL encodes the city", () => {
    const url = new URL(buildGeocodingUrl("São Paulo & Co"))
    expect(url.searchParams.get("name")).toBe("São Paulo & Co")
    expect(url.searchParams.get("count")).toBe("1")
  })
  test("forecast URL asks for local time and one day", () => {
    const url = new URL(buildForecastUrl(51.5, -0.12))
    expect(url.searchParams.get("latitude")).toBe("51.5")
    expect(url.searchParams.get("timezone")).toBe("auto")
    expect(url.searchParams.get("forecast_days")).toBe("1")
    expect(url.searchParams.get("current")).toContain("is_day")
  })
  test("forecast URL rejects impossible coordinates", () => {
    expect(() => buildForecastUrl(999, 0)).toThrow("Latitude")
    expect(() => buildForecastUrl(0, -181)).toThrow("Longitude")
    expect(() => buildForecastUrl(Number.NaN, 0)).toThrow("Latitude")
  })
})

describe("computeAdvice", () => {
  test("calm, dry, low-UV day needs nothing", () => {
    expect(computeAdvice(forecast())).toEqual({ umbrella: false, sunscreen: false, jacket: false })
  })
  test("umbrella when the weather code is rain", () => {
    expect(computeAdvice(forecast({ weather_code: 63 })).umbrella).toBe(true)
  })
  test("umbrella when precipitation is falling, whatever the code", () => {
    expect(computeAdvice(forecast({ weather_code: 3, precipitation: 0.2 })).umbrella).toBe(true)
  })
  test("no umbrella for fog", () => {
    expect(computeAdvice(forecast({ weather_code: 45 })).umbrella).toBe(false)
  })
  test("sunscreen when peak UV is above 3 in daylight", () => {
    expect(computeAdvice(forecast({}, { uv_index_max: [6] })).sunscreen).toBe(true)
  })
  test("UV of exactly 3 does not trigger sunscreen", () => {
    expect(computeAdvice(forecast({}, { uv_index_max: [3] })).sunscreen).toBe(false)
  })
  test("no sunscreen after dark at the place searched", () => {
    expect(computeAdvice(forecast({ is_day: 0 }, { uv_index_max: [8] })).sunscreen).toBe(false)
  })
  test("falls back to current UV when the daily peak is missing", () => {
    expect(computeAdvice(forecast({ uv_index: 5 }, { uv_index_max: [] })).sunscreen).toBe(true)
  })
  test("jacket at exactly 20 km/h, not below", () => {
    expect(computeAdvice(forecast({ wind_speed_10m: 20 })).jacket).toBe(true)
    expect(computeAdvice(forecast({ wind_speed_10m: 19.9 })).jacket).toBe(false)
  })
})

describe("geocodeCity (API mocked)", () => {
  test("returns the first match", async () => {
    const { fn, calls } = fakeFetch({
      results: [{ name: "Lisbon", latitude: 38.7, longitude: -9.1, country: "Portugal", admin1: "Lisbon" }],
    })
    const place = await geocodeCity(" Lisbon ", fn)
    expect(place).toEqual({ name: "Lisbon", latitude: 38.7, longitude: -9.1, country: "Portugal", admin1: "Lisbon" })
    expect(new URL(calls[0]).searchParams.get("name")).toBe("Lisbon")
  })
  test("says so when nothing matches (Open-Meteo omits `results`)", async () => {
    const { fn } = fakeFetch({ generationtime_ms: 0.1 })
    await expect(geocodeCity("Nowhereville", fn)).rejects.toThrow('No place found for "Nowhereville"')
  })
  test("validates input before calling the API", async () => {
    const { fn, calls } = fakeFetch({})
    await expect(geocodeCity("  ", fn)).rejects.toThrow("Type a city name")
    expect(calls).toHaveLength(0)
  })
  test("rejects a result without coordinates", async () => {
    const { fn } = fakeFetch({ results: [{ name: "Lisbon" }] })
    await expect(geocodeCity("Lisbon", fn)).rejects.toThrow("incomplete")
  })
  test("turns a network failure into a readable message", async () => {
    const failing = async () => {
      throw new TypeError("fetch failed")
    }
    await expect(geocodeCity("Lisbon", failing)).rejects.toThrow("Couldn't reach the place search service")
  })
})

describe("fetchForecast (API mocked)", () => {
  test("returns a complete forecast", async () => {
    const data = forecast()
    const { fn } = fakeFetch(data)
    expect(await fetchForecast(0, 0, fn)).toEqual(data)
  })
  test("passes on Open-Meteo's error reason", async () => {
    const { fn } = fakeFetch({ error: true, reason: "Parameter 'current' is invalid" }, 400)
    await expect(fetchForecast(0, 0, fn)).rejects.toThrow("HTTP 400): Parameter 'current' is invalid")
  })
  test("rejects a response missing fields the app reads", async () => {
    const { fn } = fakeFetch({ current: { temperature_2m: 10 }, daily: {} })
    await expect(fetchForecast(0, 0, fn)).rejects.toThrow("incomplete data")
  })
  test("handles a non-JSON body", async () => {
    const fn = async () => new Response("<html>Bad gateway</html>", { status: 502 })
    await expect(fetchForecast(0, 0, fn)).rejects.toThrow("couldn't read (HTTP 502)")
  })
})

describe("formatting", () => {
  test("local time is taken from the string, not the viewer's time zone", () => {
    expect(formatLocalTime("2026-12-02T07:41")).toBe("07:41")
    expect(formatLocalTime("garbage")).toBe("--:--")
  })
  test("local date is written out", () => {
    expect(formatLocalDate("2026-12-02T23:30")).toBe("Wednesday, December 2, 2026")
  })
  test("weather codes have plain descriptions", () => {
    expect(weatherDescription(0)).toBe("Clear sky")
    expect(weatherDescription(63)).toBe("Rain")
    expect(weatherDescription(95)).toBe("Thunderstorm")
    expect(weatherDescription(123)).toBe("Unknown")
  })
})
