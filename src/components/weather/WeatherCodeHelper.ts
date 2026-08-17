import type { LucideIcon } from 'lucide-react'
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Cloudy,
  Sun,
} from 'lucide-react'

/**
 * OpenWeather condition id → icon name.
 * @see https://openweathermap.org/weather-conditions
 */
const CODES: Record<number, string> = {
  // Thunderstorm
  200: 'thunderstorm-light-rain',
  201: 'thunderstorm-rain',
  202: 'thunderstorm-heavy-rain',
  210: 'light-thunderstorm',
  211: 'thunderstorm',
  212: 'heavy-thunderstorm',
  221: 'ragged-thunderstorm',
  230: 'thunderstorm-light-drizzle',
  231: 'thunderstorm-drizzle',
  232: 'thunderstorm-heavy-drizzle',

  // Drizzle
  300: 'light-intensity-drizzle',
  301: 'drizzle',
  302: 'heavy-intensity-drizzle',
  310: 'light-intensity-drizzle-rain',
  311: 'drizzle-rain',
  312: 'heavy-intensity-drizzle-rain',
  313: 'shower-rain-and-drizzle',
  314: 'heavy-shower-rain-and-drizzle',
  321: 'shower-drizzle',

  // Rain
  500: 'light-rain',
  501: 'moderate-rain',
  502: 'heavy-intensity-rain',
  503: 'very-heavy-rain',
  504: 'extreme-rain',
  511: 'freezing-rain',
  520: 'light-intensity-shower-rain',
  521: 'shower-rain',
  522: 'heavy-intensity-shower-rain',
  531: 'ragged-shower-rain',

  // Snow
  600: 'light-snow',
  601: 'snow',
  602: 'heavy-snow',
  611: 'sleet',
  612: 'shower-sleet',
  613: 'shower-sleet',
  615: 'light-rain-and-snow',
  616: 'rain-and-snow',
  620: 'light-shower-snow',
  621: 'shower-snow',
  622: 'heavy-shower-snow',

  // Atmosphere
  701: 'mist',
  711: 'smoke',
  721: 'haze',
  731: 'sand-dust-whirls',
  741: 'fog',
  751: 'sand',
  761: 'dust',
  762: 'volcanic-ash',
  771: 'squalls',
  781: 'tornado',

  // Clear / clouds
  800: 'clear-sky',
  801: 'few-clouds',
  802: 'scattered-clouds',
  803: 'broken-clouds',
  804: 'overcast-clouds',
}

const ICONS: Record<string, LucideIcon> = {
  'thunderstorm-light-rain': CloudLightning,
  'thunderstorm-rain': CloudLightning,
  'thunderstorm-heavy-rain': CloudLightning,
  'light-thunderstorm': CloudLightning,
  thunderstorm: CloudLightning,
  'heavy-thunderstorm': CloudLightning,
  'ragged-thunderstorm': CloudLightning,
  'thunderstorm-light-drizzle': CloudLightning,
  'thunderstorm-drizzle': CloudLightning,
  'thunderstorm-heavy-drizzle': CloudLightning,

  'light-intensity-drizzle': CloudDrizzle,
  drizzle: CloudDrizzle,
  'heavy-intensity-drizzle': CloudDrizzle,
  'light-intensity-drizzle-rain': CloudDrizzle,
  'drizzle-rain': CloudDrizzle,
  'heavy-intensity-drizzle-rain': CloudDrizzle,
  'shower-rain-and-drizzle': CloudDrizzle,
  'heavy-shower-rain-and-drizzle': CloudDrizzle,
  'shower-drizzle': CloudDrizzle,

  'light-rain': CloudRain,
  'moderate-rain': CloudRain,
  'heavy-intensity-rain': CloudRainWind,
  'very-heavy-rain': CloudRainWind,
  'extreme-rain': CloudRainWind,
  'freezing-rain': CloudRain,
  'light-intensity-shower-rain': CloudRain,
  'shower-rain': CloudRain,
  'heavy-intensity-shower-rain': CloudRainWind,
  'ragged-shower-rain': CloudRainWind,

  'light-snow': CloudSnow,
  snow: CloudSnow,
  'heavy-snow': CloudSnow,
  sleet: CloudSnow,
  'shower-sleet': CloudSnow,
  'light-rain-and-snow': CloudSnow,
  'rain-and-snow': CloudSnow,
  'light-shower-snow': CloudSnow,
  'shower-snow': CloudSnow,
  'heavy-shower-snow': CloudSnow,

  mist: CloudFog,
  smoke: CloudFog,
  haze: CloudFog,
  'sand-dust-whirls': CloudFog,
  fog: CloudFog,
  sand: CloudFog,
  dust: CloudFog,
  'volcanic-ash': CloudFog,
  squalls: CloudFog,
  tornado: CloudFog,

  'clear-sky': Sun,
  'few-clouds': CloudSun,
  'scattered-clouds': Cloud,
  'broken-clouds': Cloudy,
  'overcast-clouds': Cloudy,

  'no-code': Cloud,
}

/**
 * Resolve an OpenWeather condition id to a stable icon name.
 *
 * @param code - OpenWeather `weather.id`
 * @returns Icon name used by `getWeatherIcon`
 *
 * @see https://openweathermap.org/weather-conditions
 */
export function icon(code: number): string {
  const name = CODES[code]

  if (!name) {
    console.warn(`No icon defined for code "${code}"`)
    return 'no-code'
  }

  return name
}

/**
 * Resolve an OpenWeather condition id to a Lucide icon component.
 *
 * @param code - OpenWeather `weather.id`
 * @returns Lucide icon component
 */
export function getWeatherIcon(code: number): LucideIcon {
  return ICONS[icon(code)] ?? Cloud
}
