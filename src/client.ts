import type { APIRegistration, RequestOptions } from '@getdashfy/types'
import { getErrorMessage, stringifyValue } from '@getdashfy/utils'

import type {
  CombinedWeather,
  CurrentWeather,
  CurrentWeatherResponse,
  DailyForecastResponse,
  ForecastDay,
  WeatherForecastParams,
  WeatherLocationParams,
  WeatherUnits,
} from './types'
import { getOpenWeatherErrorMessage, isOpenWeatherError } from './utils'

const DEFAULT_API_BASE_URL = 'https://api.openweathermap.org'
const DEFAULT_TIMEOUT = 10_000
const DEFAULT_UNITS: WeatherUnits = 'metric'
const DEFAULT_LANG = 'en'
const DEFAULT_LIMIT = 3
const DEFAULT_USER_AGENT = '@getdashfy/ext-weather'

export interface WeatherClientConfig {
  /**
   * OpenWeatherMap API key
   * Required. A free Current Weather & Forecast key is enough.
   * @see https://openweathermap.org/
   */
  token: string
  /**
   * OpenWeatherMap API base URL
   * @default 'https://api.openweathermap.org'
   */
  baseUrl?: string
  /**
   * Request timeout in milliseconds
   * @default 10_000
   */
  timeout?: number
  /**
   * Units of measurement
   * @default 'metric'
   */
  units?: WeatherUnits
}

/**
 * Creates an OpenWeatherMap API client for fetching current weather and daily forecasts.
 *
 * Uses the free Current Weather and Daily Forecast 16 Days APIs with `q=city,country`.
 *
 * @param config - Client configuration
 * @param config.token - OpenWeatherMap API key
 * @param config.baseUrl - OpenWeatherMap API base URL (default: 'https://api.openweathermap.org')
 * @param config.timeout - Request timeout in milliseconds (default: 10_000)
 * @param config.units - Units of measurement (default: 'metric')
 * @returns API registration function for Dashfy
 *
 * @example
 * ```ts
 * import { Dashfy } from '@getdashfy/server'
 * import { createWeatherClient } from '@getdashfy/ext-weather/client'
 *
 * const dashfy = new Dashfy()
 *
 * dashfy.registerApi(
 *   'weather',
 *   createWeatherClient({
 *     token: process.env.WEATHER_API_TOKEN!,
 *   }),
 * )
 * ```
 *
 * @see https://openweathermap.org/ - Get your OpenWeatherMap API key
 * @see https://openweathermap.org/current - Current weather API
 * @see https://openweathermap.org/forecast16 - Daily forecast API
 */
export function createWeatherClient(config: WeatherClientConfig): APIRegistration {
  const {
    token,
    baseUrl = DEFAULT_API_BASE_URL,
    timeout = DEFAULT_TIMEOUT,
    units = DEFAULT_UNITS,
  } = config

  if (!token) {
    throw new Error(
      '@getdashfy/ext-weather requires an OpenWeatherMap API token. Set WEATHER_API_TOKEN or pass token to createWeatherClient.',
    )
  }

  return ({ logger, request }) => {
    if (!request) {
      throw new Error(
        '@getdashfy/ext-weather requires the request helper. Make sure you are using @getdashfy/server',
      )
    }

    /**
     * Build and execute a request to the OpenWeatherMap API.
     */
    const buildRequest = async <T>(path: string, params?: Record<string, unknown>): Promise<T> => {
      const url = new URL(path, baseUrl)

      url.searchParams.set('appid', token)

      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            const stringValue = stringifyValue(value)

            if (stringValue !== '') {
              url.searchParams.set(key, stringValue)
            }
          }
        })
      }

      const requestOptions: RequestOptions = {
        url: url.toString(),
        method: 'GET',
        headers: {
          'User-Agent': DEFAULT_USER_AGENT,
        },
        timeout,
      }

      const paramsDebug = params ? `${JSON.stringify(params)}` : ''
      logger.info(`[weather] Fetching ${url.toString()}${paramsDebug}`)

      try {
        const data = await request(requestOptions)

        if (isOpenWeatherError(data)) {
          throw new Error(getOpenWeatherErrorMessage(data))
        }

        return data as T
      } catch (error) {
        throw new Error(`Weather API error: ${getErrorMessage(error)}`)
      }
    }

    /**
     * Normalize a Current Weather API response into widget-friendly current weather.
     */
    const normalizeCurrent = (
      response: CurrentWeatherResponse,
      city: string,
      country: string,
    ): CurrentWeather => {
      if (!response.main) {
        throw new Error(`Weather API error: no current weather for ${city}, ${country}`)
      }

      return {
        temp: response.main.temp,
        feelsLike: response.main.feels_like,
        weather: response.weather ?? [],
        city,
        country,
        units,
      }
    }

    /**
     * Normalize a Daily Forecast API response into forecast days, sliced to `limit`.
     */
    const normalizeForecast = (response: DailyForecastResponse, limit: number): ForecastDay[] => {
      return (response.list ?? []).slice(0, limit).map((record) => ({
        dt: record.dt,
        temp: {
          min: record.temp.min,
          max: record.temp.max,
        },
        weather: record.weather ?? [],
      }))
    }

    /**
     * Fetch current weather for a city and country.
     */
    const fetchCurrent = async ({
      city,
      country,
      lang = DEFAULT_LANG,
    }: WeatherLocationParams): Promise<CurrentWeather> => {
      const response = await buildRequest<CurrentWeatherResponse>('/data/2.5/weather', {
        q: `${city},${country}`,
        units,
        lang,
      })

      return normalizeCurrent(response, city, country)
    }

    /**
     * Fetch a daily forecast for a city and country.
     */
    const fetchForecast = async ({
      city,
      country,
      lang = DEFAULT_LANG,
      limit = DEFAULT_LIMIT,
    }: WeatherForecastParams): Promise<ForecastDay[]> => {
      const response = await buildRequest<DailyForecastResponse>('/data/2.5/forecast/daily', {
        q: `${city},${country}`,
        cnt: limit,
        units,
        lang,
      })

      return normalizeForecast(response, limit)
    }

    return {
      /**
       * Get current weather conditions for a city and country.
       */
      current: async (params: WeatherLocationParams): Promise<CurrentWeather> => {
        return fetchCurrent(params)
      },

      /**
       * Get a daily forecast for a city and country, sliced to `limit` days.
       */
      forecast: async (params: WeatherForecastParams): Promise<ForecastDay[]> => {
        return fetchForecast(params)
      },

      /**
       * Get current weather and a daily forecast in a single call.
       * Fetches current and daily forecast in parallel.
       */
      combined: async (params: WeatherForecastParams): Promise<CombinedWeather> => {
        const { city, country, lang = DEFAULT_LANG, limit = DEFAULT_LIMIT } = params

        const [currentResponse, forecastResponse] = await Promise.all([
          buildRequest<CurrentWeatherResponse>('/data/2.5/weather', {
            q: `${city},${country}`,
            units,
            lang,
          }),
          buildRequest<DailyForecastResponse>('/data/2.5/forecast/daily', {
            q: `${city},${country}`,
            cnt: limit,
            units,
            lang,
          }),
        ])

        return {
          current: normalizeCurrent(currentResponse, city, country),
          forecast: normalizeForecast(forecastResponse, limit),
        }
      },
    }
  }
}
