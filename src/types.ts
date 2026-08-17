export type WeatherUnits = 'standard' | 'metric' | 'imperial'

export interface WeatherCondition {
  id: number
  main: string
  description: string
  icon: string
}

export interface GeoLocation {
  name: string
  lat: number
  lon: number
  country: string
  state?: string
}

export interface OpenWeatherError {
  cod: number | string
  message: string
  parameters?: string[]
}

export interface OneCallCurrentRecord {
  dt: number
  sunrise?: number
  sunset?: number
  temp: number
  feels_like: number
  pressure?: number
  humidity?: number
  dew_point?: number
  uvi?: number
  clouds?: number
  visibility?: number
  wind_speed?: number
  wind_deg?: number
  wind_gust?: number
  weather: WeatherCondition[]
}

export interface OneCallCurrentResponse {
  lat: number
  lon: number
  timezone?: string
  timezone_offset?: number
  data: OneCallCurrentRecord[]
}

export interface OneCallDailyTemp {
  day?: number
  min: number
  max: number
  night?: number
  eve?: number
  morn?: number
}

export interface OneCallDailyRecord {
  dt: number
  sunrise?: number
  sunset?: number
  temp: OneCallDailyTemp
  feels_like?: {
    day?: number
    night?: number
    eve?: number
    morn?: number
  }
  pressure?: number
  humidity?: number
  weather: WeatherCondition[]
  clouds?: number
  pop?: number
  uvi?: number
}

export interface OneCallDailyResponse {
  lat: number
  lon: number
  timezone?: string
  timezone_offset?: number
  data: OneCallDailyRecord[]
}

export interface CurrentWeather {
  temp: number
  feelsLike: number
  weather: WeatherCondition[]
  city: string
  country: string
  units: WeatherUnits
}

export interface ForecastDay {
  dt: number
  temp: {
    min: number
    max: number
  }
  weather: WeatherCondition[]
}

export interface CombinedWeather {
  current: CurrentWeather
  forecast: ForecastDay[]
}

export interface WeatherLocationParams {
  city: string
  country: string
  lang?: string
}

export interface WeatherForecastParams extends WeatherLocationParams {
  limit?: number
}
