import type { APIRegistration, RequestOptions } from '@getdashfy/types'
import { getErrorMessage, stringifyValue } from '@getdashfy/utils'

import type {
  CombinedWeather,
  CurrentWeather,
  ForecastDay,
  GeoLocation,
  OneCallCurrentResponse,
  OneCallDailyResponse,
  WeatherForecastParams,
  WeatherLocationParams,
  WeatherUnits,
} from './types'
import { geocodeCacheKey, getOpenWeatherErrorMessage, isOpenWeatherError } from './utils'

const DEFAULT_API_BASE_URL = 'https://api.openweathermap.org'
const DEFAULT_TIMEOUT = 10_000
const DEFAULT_UNITS: WeatherUnits = 'metric'
const DEFAULT_LANG = 'en'
const DEFAULT_LIMIT = 3
const DEFAULT_USER_AGENT = '@getdashfy/ext-weather'

export interface WeatherClientConfig {
  /**
   * OpenWeatherMap API key
   * Required. One Call API 4.0 is a separate subscription.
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
 * Uses the Geocoding API to resolve `city` + `country` to coordinates, then One Call API 4.0
 * for current conditions and the 1-day timeline. Geocode results are cached in memory.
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
 * @see https://openweathermap.org/api/one-call-4?collection=one_call_api - One Call API 4.0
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

    const geocodeCache = new Map<string, GeoLocation>()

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
     * Resolve city and country to geographic coordinates.
     * Results are cached in memory for the lifetime of the client.
     */
    const geocode = async (city: string, country: string): Promise<GeoLocation> => {
      const cacheKey = geocodeCacheKey(city, country)
      const cached = geocodeCache.get(cacheKey)

      if (cached) {
        return cached
      }

      const results = await buildRequest<GeoLocation[]>('/geo/1.0/direct', {
        q: `${city},${country}`,
        limit: 1,
      })

      const location = results[0]

      if (!location) {
        throw new Error(`Weather API error: location not found for ${city}, ${country}`)
      }

      geocodeCache.set(cacheKey, location)

      return location
    }

    /**
     * Normalize a One Call current response into widget-friendly current weather.
     */
    const normalizeCurrent = (
      response: OneCallCurrentResponse,
      city: string,
      country: string,
    ): CurrentWeather => {
      const record = response.data[0]

      if (!record) {
        throw new Error(`Weather API error: no current weather for ${city}, ${country}`)
      }

      return {
        temp: record.temp,
        feelsLike: record.feels_like,
        weather: record.weather ?? [],
        city,
        country,
        units,
      }
    }

    /**
     * Normalize a One Call 1-day timeline into forecast days, sliced to `limit`.
     */
    const normalizeForecast = (response: OneCallDailyResponse, limit: number): ForecastDay[] => {
      return (response.data ?? []).slice(0, limit).map((record) => ({
        dt: record.dt,
        temp: {
          min: record.temp.min,
          max: record.temp.max,
        },
        weather: record.weather ?? [],
      }))
    }

    /**
     * Fetch current weather for a geocoded city.
     */
    const fetchCurrent = async ({
      city,
      country,
      lang = DEFAULT_LANG,
    }: WeatherLocationParams): Promise<CurrentWeather> => {
      const { lat, lon } = await geocode(city, country)
      const response = await buildRequest<OneCallCurrentResponse>('/data/4.0/onecall/current', {
        lat,
        lon,
        units,
        lang,
      })

      return normalizeCurrent(response, city, country)
    }

    /**
     * Fetch a daily forecast for a geocoded city.
     */
    const fetchForecast = async ({
      city,
      country,
      lang = DEFAULT_LANG,
      limit = DEFAULT_LIMIT,
    }: WeatherForecastParams): Promise<ForecastDay[]> => {
      const { lat, lon } = await geocode(city, country)
      const response = await buildRequest<OneCallDailyResponse>('/data/4.0/onecall/timeline/1day', {
        lat,
        lon,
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
       * Geocodes once, then fetches current and 1-day timeline in parallel.
       */
      combined: async (params: WeatherForecastParams): Promise<CombinedWeather> => {
        const { city, country, lang = DEFAULT_LANG, limit = DEFAULT_LIMIT } = params
        const { lat, lon } = await geocode(city, country)

        const [currentResponse, forecastResponse] = await Promise.all([
          buildRequest<OneCallCurrentResponse>('/data/4.0/onecall/current', {
            lat,
            lon,
            units,
            lang,
          }),
          buildRequest<OneCallDailyResponse>('/data/4.0/onecall/timeline/1day', {
            lat,
            lon,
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
