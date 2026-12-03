import { useEffect, useState, type FormEvent } from "react"
import { MapPin, Search, RefreshCw, CloudSun, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { WeatherCard } from "@/components/WeatherCard"
import { AdviceCard } from "@/components/AdviceCard"
import { useWeather } from "@/hooks/useWeather"
import { MAX_QUERY_LENGTH } from "@/lib/weather"

export default function App() {
  const { weather, location, advice, loading, error, searchCity, fetchByGeolocation } = useWeather()
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("city") ?? "")

  // A link like /?city=London opens straight to that city's forecast.
  useEffect(() => {
    const city = new URLSearchParams(window.location.search).get("city")
    if (city) searchCity(city)
  }, [searchCity])

  function handleSearch(e: FormEvent) {
    e.preventDefault()
    searchCity(query)
    const url = new URL(window.location.href)
    url.searchParams.set("city", query.trim())
    window.history.replaceState(null, "", url)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 flex flex-col">
      {/* Header */}
      <header className="bg-white/70 backdrop-blur border-b border-border/50 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <CloudSun className="w-6 h-6 text-primary shrink-0" />
          <span className="font-bold text-lg tracking-tight">WeatherWear</span>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
        {/* Search */}
        <div className="space-y-2">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a city..."
              aria-label="City"
              maxLength={MAX_QUERY_LENGTH}
              className="bg-white/80"
            />
            <Button type="submit" disabled={loading} size="icon" aria-label="Search">
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </Button>
          </form>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchByGeolocation}
            disabled={loading}
            className="bg-white/80 gap-1.5"
          >
            <MapPin className="w-3.5 h-3.5" />
            Use my location
          </Button>
        </div>

        {/* Error */}
        {error && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="pt-4 pb-4 flex items-center gap-3 text-destructive">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p className="text-sm">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Empty state */}
        {!weather && !loading && !error && (
          <div className="text-center py-20 space-y-3">
            <CloudSun className="w-16 h-16 mx-auto text-primary/40" />
            <p className="text-muted-foreground text-lg font-medium">What should you wear today?</p>
            <p className="text-sm text-muted-foreground">
              Search a city or use your location to get started.
            </p>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-44 bg-white/60 rounded-xl" />
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => <div key={i} className="h-36 bg-white/60 rounded-xl" />)}
            </div>
          </div>
        )}

        {/* Results */}
        {weather && location && advice && !loading && (
          <div className="space-y-4">
            <WeatherCard weather={weather} location={location} />

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide px-1">
                What to pack today
              </h2>
              <AdviceCard advice={advice} />
            </div>

            <p className="text-xs text-center text-muted-foreground pb-4">
              Data from{" "}
              <a
                href="https://open-meteo.com"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-foreground"
              >
                Open-Meteo
              </a>{" "}
              · Updated just now
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
