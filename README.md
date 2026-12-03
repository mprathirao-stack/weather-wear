# WeatherWear

[![check](https://github.com/mprathirao-stack/weather-wear/actions/workflows/check.yml/badge.svg)](https://github.com/mprathirao-stack/weather-wear/actions/workflows/check.yml)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

A small web app that answers one everyday question: **do I need an umbrella, sunscreen or a
jacket today?** Search any city (or use your location) and it turns the live forecast into three
yes/no calls.

![WeatherWear showing the current weather in London and the three packing calls: umbrella yes, sunscreen no, jacket no](docs/img/london.png)

It's a small learning project. The point is to show a public API used carefully: requests
built and validated, responses checked, failures explained to the user, and the rules
tested without touching the network.

## What it shows

- **API integration:** two keyless [Open-Meteo](https://open-meteo.com) APIs, chained: place
  search (city to coordinates), then the forecast for those coordinates in the place's own
  time zone. No API key, so nothing secret to manage.
- **Validation:** the search text is trimmed and length-limited, and coordinates are
  range-checked, before any request goes out. Responses are checked for every field the app
  reads, so a changed API shows a clear error instead of a screen full of `NaN`.
- **Error handling:** "no place found", a network failure, an HTTP error (with Open-Meteo's own
  reason passed on), and an unreadable response each get a plain message.
- **Tests:** 27 unit tests on the data handling, with the API replaced by a fake `fetch`.

![The error shown when a search matches no place](docs/img/not-found.png)

## What I decided

- **Keep the logic out of React.** Requests, checks and the packing rules live in one
  plain TypeScript file (`src/lib/weather.ts`), so they can be tested with a fake `fetch` and
  read in one place. The React code only displays results.
- **Use the place's time, not the viewer's.** Sunscreen depends on whether the sun is up *where
  you searched*, so it uses the API's `is_day` flag, and sunrise, sunset and the date are shown
  in that place's local time. Looking up a city where it's already night shouldn't say "wear
  sunscreen" just because it's daytime where you are.
- **Simple, visible rules over clever ones.** Umbrella if the weather code is rain or any
  precipitation is falling; sunscreen if today's peak UV index is above 3 and it's daytime; a
  jacket if wind is 20 km/h or more. The thresholds are named constants, easy to find and change.

## Tech stack

TypeScript · React 19 · Vite · Tailwind CSS and shadcn/ui · Open-Meteo APIs · Bun (package
manager and test runner) · oxlint · GitHub Actions

## Run it in 60 seconds

Needs [Bun](https://bun.sh).

```bash
git clone https://github.com/mprathirao-stack/weather-wear && cd weather-wear
bun install
bun run dev
```

Open the address it prints (usually http://localhost:5173). A link like
`http://localhost:5173/?city=Tokyo` opens straight to that city.

To run everything CI runs (lint with warnings as errors, unit tests, type-check, production build):

```bash
bun run check
```

## How it works

```mermaid
flowchart LR
    Q["City typed in<br/>or my location"] --> G["geocodeCity<br/>Open-Meteo place search"]
    G --> F["fetchForecast<br/>now + today, local time zone"]
    F --> A["computeAdvice<br/>umbrella, sunscreen, jacket"]
    A --> U["Two cards:<br/>weather and advice"]
```

1. **Search.** `normalizeCityQuery` cleans the input; `geocodeCity` asks Open-Meteo's place
   search for the best match and checks it has a name and coordinates.
2. **Forecast.** `fetchForecast` requests current conditions and today's summary for those
   coordinates with `timezone=auto`, then checks the response has every field the app uses.
3. **Advice.** `computeAdvice` applies the three rules above and returns
   `{ umbrella, sunscreen, jacket }`.
4. **Display.** The `useWeather` hook tracks loading and error state and passes results to two
   cards: the current weather and the packing advice.

"Use my location" uses the browser's location permission and labels the place by its
coordinates, because Open-Meteo has no reverse geocoding (coordinates to place name).

```
src/
  lib/weather.ts         requests, response checks, packing rules, formatting
  lib/weather.test.ts    unit tests (bun test), API mocked
  hooks/useWeather.ts    loading / error state for the UI
  components/            WeatherCard, AdviceCard, WeatherIcon, shadcn/ui parts
  App.tsx                search box, location button, layout
```

## What's next

- A short hourly view ("rain after 3 p.m.") instead of only right now.
- Remember the last city searched.
- Browser tests (Playwright) for the search and error flows.

## Licence

MIT. Weather data from [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
