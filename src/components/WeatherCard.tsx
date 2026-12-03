import { Droplets, Wind, Thermometer, Eye } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { WeatherIcon } from "./WeatherIcon"
import { formatLocalDate, formatLocalTime, weatherDescription } from "@/lib/weather"
import type { WeatherResponse, GeoLocation } from "@/types/weather"

interface WeatherCardProps {
  weather: WeatherResponse
  location: GeoLocation
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="text-muted-foreground">{icon}</div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  )
}

export function WeatherCard({ weather, location }: WeatherCardProps) {
  const { current, daily } = weather
  // Open-Meteo returns times in the place's own time zone, so show them as-is.
  const sunrise = formatLocalTime(daily.sunrise[0])
  const sunset = formatLocalTime(daily.sunset[0])

  const locationLabel = [location.name, location.admin1, location.country]
    .filter(Boolean)
    .join(", ")

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl">{locationLabel}</CardTitle>
        <CardDescription>
          {formatLocalDate(current.time)} · local time {formatLocalTime(current.time)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-6">
          <WeatherIcon code={current.weather_code} isDay={current.is_day === 1} />
          <div>
            <p className="text-5xl font-bold tracking-tight">{Math.round(current.temperature_2m)}°C</p>
            <p className="text-muted-foreground capitalize mt-1">
              {weatherDescription(current.weather_code)}
            </p>
            <p className="text-sm text-muted-foreground">
              Feels like {Math.round(current.apparent_temperature)}°C
            </p>
          </div>
          <div className="ml-auto text-right hidden sm:block">
            <p className="text-sm text-muted-foreground">H: {Math.round(daily.temperature_2m_max[0])}°</p>
            <p className="text-sm text-muted-foreground">L: {Math.round(daily.temperature_2m_min[0])}°</p>
          </div>
        </div>

        <Separator />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatItem
            icon={<Droplets className="w-4 h-4" />}
            label="Humidity"
            value={`${current.relative_humidity_2m}%`}
          />
          <StatItem
            icon={<Wind className="w-4 h-4" />}
            label="Wind"
            value={`${Math.round(current.wind_speed_10m)} km/h`}
          />
          <StatItem
            icon={<Eye className="w-4 h-4" />}
            label="UV Index"
            value={`${(daily.uv_index_max[0] ?? current.uv_index).toFixed(1)}`}
          />
          <StatItem
            icon={<Thermometer className="w-4 h-4" />}
            label="Sunrise / Sunset"
            value={`${sunrise} / ${sunset}`}
          />
        </div>
      </CardContent>
    </Card>
  )
}
