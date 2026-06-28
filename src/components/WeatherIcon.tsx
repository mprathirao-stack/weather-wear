import {
  Sun, CloudSun, Cloud, CloudRain, CloudSnow, CloudLightning,
  CloudDrizzle, CloudFog, Wind, Snowflake
} from "lucide-react"

interface WeatherIconProps {
  code: number
  isDay: boolean
  className?: string
}

export function WeatherIcon({ code, isDay, className = "w-16 h-16" }: WeatherIconProps) {
  const props = { className }

  if (code === 0) return isDay ? <Sun {...props} className={`${className} text-yellow-400`} /> : <Sun {...props} className={`${className} text-slate-300`} />
  if (code <= 2) return <CloudSun {...props} className={`${className} text-yellow-300`} />
  if (code === 3) return <Cloud {...props} className={`${className} text-slate-400`} />
  if (code <= 49) return <CloudFog {...props} className={`${className} text-slate-300`} />
  if (code <= 59) return <CloudDrizzle {...props} className={`${className} text-blue-400`} />
  if (code <= 67) return <CloudRain {...props} className={`${className} text-blue-500`} />
  if (code <= 77) return code === 71 || code === 73 || code === 75 || code === 77
    ? <Snowflake {...props} className={`${className} text-blue-200`} />
    : <CloudSnow {...props} className={`${className} text-blue-200`} />
  if (code <= 82) return <CloudRain {...props} className={`${className} text-blue-600`} />
  if (code <= 86) return <CloudSnow {...props} className={`${className} text-blue-300`} />
  if (code <= 99) return <CloudLightning {...props} className={`${className} text-purple-500`} />
  return <Wind {...props} className={`${className} text-slate-400`} />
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
