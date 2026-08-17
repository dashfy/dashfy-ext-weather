import {
  useApiSubscription,
  Widget,
  WidgetBody,
  WidgetEmpty,
  WidgetError,
  WidgetErrorBoundary,
  WidgetHeader,
  WidgetLoader,
} from '@getdashfy/ui'
import { CloudSun } from 'lucide-react'

import type { CombinedWeather } from '@/types'
import { formatTempUnit, roundTemp } from '@/utils'

import { getWeatherIcon } from './WeatherCodeHelper'
import { WeatherForecastItem } from './WeatherForecastItem'

const DEFAULT_TITLE = 'Weather'
const DEFAULT_LANG = 'en'
const DEFAULT_LIMIT = 3

export interface WeatherProps {
  /**
   * API subscription ID
   * @default 'weather'
   */
  api?: string
  /**
   * API endpoint to call
   * @default 'combined'
   */
  endpoint?: string
  /**
   * Custom widget title
   * @default 'Weather'
   */
  title?: string
  /**
   * The city you want to display weather for
   */
  city: string
  /**
   * The country you want to display weather for
   */
  country: string
  /**
   * Lang used to display weather info
   * @default 'en'
   */
  lang?: string
  /**
   * Limit displayed days
   * @default 3
   */
  limit?: number
}

/**
 * Displays current weather and a multi-day forecast for a city and country.
 *
 * @example
 * ```yaml
 * - extension: weather
 *   widget: Weather
 *   city: Paris
 *   country: FR
 *   lang: fr
 *   limit: 2
 * ```
 */
export const Weather = ({
  api = 'weather',
  endpoint = 'combined',
  title,
  city,
  country,
  lang = DEFAULT_LANG,
  limit = DEFAULT_LIMIT,
}: WeatherProps) => {
  const { data, error, loading } = useApiSubscription({
    api,
    endpoint,
    params: { city, country, lang, limit },
  })

  const subject = `${city} - ${country}`
  const headerTitle = title ?? DEFAULT_TITLE

  if (loading && !data) {
    return (
      <Widget>
        <WidgetHeader icon={<CloudSun />} subject={subject} title={headerTitle} />
        <WidgetBody>
          <WidgetLoader />
        </WidgetBody>
      </Widget>
    )
  }

  if (error) {
    return (
      <Widget>
        <WidgetHeader icon={<CloudSun />} subject={subject} title={headerTitle} />
        <WidgetBody>
          <WidgetError error={error} />
        </WidgetBody>
      </Widget>
    )
  }

  const weather = data as CombinedWeather | null
  const current = weather?.current
  const forecast = weather?.forecast ?? []
  const condition = current?.weather[0]
  const units = current?.units ?? 'metric'
  const unit = formatTempUnit(units)
  const CurrentIcon = condition ? getWeatherIcon(condition.id) : null
  const resetKeys = [city, country, lang, limit, current?.temp ?? '', forecast.length]

  return (
    <Widget>
      <WidgetHeader icon={<CloudSun />} subject={subject} title={headerTitle} />
      <WidgetBody>
        <WidgetErrorBoundary resetKeys={resetKeys}>
          {!current || !condition ? (
            <WidgetEmpty message={`No weather data for ${city}, ${country}`} />
          ) : (
            <div className="flex h-full items-center gap-8 px-2">
              <div className="flex shrink-0 flex-col whitespace-nowrap">
                <div className="flex items-start gap-2">
                  {CurrentIcon ? <CurrentIcon className="size-14" aria-hidden /> : null}
                  <span className="flex items-start">
                    <span className="text-5xl leading-none font-light">
                      {roundTemp(current.temp)}
                    </span>
                    <span className="mt-1 ml-0.5 text-lg">{unit}</span>
                  </span>
                </div>
                <div className="text-muted-foreground mt-2 capitalize">{condition.description}</div>
              </div>
              <div className="flex min-h-[7.5rem] min-w-0 flex-1 items-end justify-center gap-4">
                {forecast.map((day) => (
                  <WeatherForecastItem
                    key={day.dt}
                    temp={day.temp}
                    units={units}
                    weather={day.weather}
                  />
                ))}
              </div>
            </div>
          )}
        </WidgetErrorBoundary>
      </WidgetBody>
    </Widget>
  )
}
