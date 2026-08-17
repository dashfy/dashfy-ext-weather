import type { OpenWeatherError, WeatherUnits } from './types'

/**
 * Build a stable geocode cache key from city and country.
 *
 * @param city - City name
 * @param country - Country name or ISO code
 * @returns Cache key in the form `city|country` (lowercased)
 *
 * @example
 * ```ts
 * geocodeCacheKey('Paris', 'FR')
 * // => 'paris|fr'
 * ```
 */
export function geocodeCacheKey(city: string, country: string): string {
  return `${city.trim().toLowerCase()}|${country.trim().toLowerCase()}`
}

/**
 * Round a temperature to the nearest integer for display.
 *
 * @param temp - Temperature value
 * @returns Rounded temperature
 *
 * @example
 * ```ts
 * roundTemp(18.4)
 * // => 18
 * ```
 */
export function roundTemp(temp: number): number {
  return Math.round(temp)
}

/**
 * Return the temperature unit symbol for OpenWeather units.
 *
 * @param units - OpenWeather units of measurement
 * @returns Unit symbol
 *
 * @example
 * ```ts
 * formatTempUnit('metric')
 * // => '°C'
 * ```
 */
export function formatTempUnit(units: WeatherUnits = 'metric'): string {
  if (units === 'imperial') {
    return '°F'
  }

  if (units === 'standard') {
    return 'K'
  }

  return '°C'
}

/**
 * Check whether a response payload is an OpenWeather error body.
 *
 * @param data - Parsed API response
 * @returns True when the payload has an error `cod`
 */
export function isOpenWeatherError(data: unknown): data is OpenWeatherError {
  if (typeof data !== 'object' || data === null || !('cod' in data)) {
    return false
  }

  const { cod } = data
  const code = typeof cod === 'string' ? Number.parseInt(cod, 10) : cod

  return typeof code === 'number' && !Number.isNaN(code) && code >= 400
}

/**
 * Extract a human-readable message from an OpenWeather error payload.
 *
 * @param error - OpenWeather error body
 * @returns Error message
 */
export function getOpenWeatherErrorMessage(error: OpenWeatherError): string {
  return error.message || `OpenWeatherMap request failed with code ${String(error.cod)}`
}
