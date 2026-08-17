export type WeatherUnits = 'standard' | 'metric' | 'imperial'

export interface WeatherCondition {
  id: number
  main: string
  description: string
  icon: string
}

export interface OpenWeatherError {
  cod: number | string
  message: string
  parameters?: string[]
}

export interface CurrentWeatherResponse {
  name: string
  weather: WeatherCondition[]
  main: {
    temp: number
    feels_like: number
    temp_min?: number
    temp_max?: number
    pressure?: number
    humidity?: number
  }
  sys?: {
    country?: string
  }
  dt: number
  cod: number
}

export interface DailyForecastItem {
  dt: number
  temp: {
    day?: number
    min: number
    max: number
    night?: number
    eve?: number
    morn?: number
  }
  weather: WeatherCondition[]
}

export interface DailyForecastResponse {
  city?: {
    name?: string
    country?: string
  }
  cnt?: number
  list: DailyForecastItem[]
  cod: number | string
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
