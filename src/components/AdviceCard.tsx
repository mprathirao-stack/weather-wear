import { Umbrella, Sun, Wind } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { WeatherAdvice } from "@/types/weather"

interface AdviceCardProps {
  advice: WeatherAdvice
}

interface AdviceItem {
  key: keyof WeatherAdvice
  icon: React.ReactNode
  label: string
  yes: string
  no: string
  yesBadge: "success" | "info" | "warning"
}

const items: AdviceItem[] = [
  {
    key: "umbrella",
    icon: <Umbrella className="w-6 h-6" />,
    label: "Umbrella",
    yes: "Bring it — rain expected",
    no: "No rain expected",
    yesBadge: "info",
  },
  {
    key: "sunscreen",
    icon: <Sun className="w-6 h-6" />,
    label: "Sunscreen",
    yes: "Apply SPF — UV index is high",
    no: "Low UV or past sunset",
    yesBadge: "warning",
  },
  {
    key: "jacket",
    icon: <Wind className="w-6 h-6" />,
    label: "Jacket",
    yes: "Wear one — it's windy",
    no: "Not too windy",
    yesBadge: "success",
  },
]

export function AdviceCard({ advice }: AdviceCardProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {items.map(({ key, icon, label, yes, no, yesBadge }) => {
        const needed = advice[key]
        return (
          <Card
            key={key}
            className={`transition-all border-2 ${
              needed ? "border-primary/50 bg-primary/5" : "border-border"
            }`}
          >
            <CardContent className="pt-5 pb-4 flex flex-col items-center gap-2 text-center">
              <div
                className={`p-3 rounded-full ${
                  needed ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {icon}
              </div>
              <p className="font-semibold text-sm">{label}</p>
              <Badge variant={needed ? yesBadge : "secondary"}>
                {needed ? "Yes" : "No"}
              </Badge>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {needed ? yes : no}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
