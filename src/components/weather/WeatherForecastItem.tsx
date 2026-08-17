import type { ForecastDay, WeatherUnits } from '@/types'
import { formatTempUnit, roundTemp } from '@/utils'

import { getWeatherIcon } from './WeatherCodeHelper'

export interface WeatherForecastItemProps {
  /**
   * Daily forecast temperatures
   */
  temp: ForecastDay['temp']
  /**
   * Weather conditions for the day
   */
  weather: ForecastDay['weather']
  /**
   * Units of measurement used to format temperatures
   * @default 'metric'
   */
  units?: WeatherUnits
}

/**
 * Renders a single forecast day: icon, description, and min/max temperatures.
 */
export const WeatherForecastItem = ({
  temp,
  weather,
  units = 'metric',
}: WeatherForecastItemProps) => {
  const condition = weather[0]
  const Icon = getWeatherIcon(condition?.id ?? 0)
  const unit = formatTempUnit(units)

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center text-center">
      <Icon className="mb-2 size-8" aria-hidden />
      {condition ? (
        <span className="text-muted-foreground mb-2 w-full text-sm capitalize">
          {condition.description}
        </span>
      ) : null}
      <div className="flex w-full justify-center gap-2 text-sm">
        <span>
          min.
          <br />
          {roundTemp(temp.min)}
          {unit}
        </span>
        <span>
          max.
          <br />
          {roundTemp(temp.max)}
          {unit}
        </span>
      </div>
    </div>
  )
}
