// Fetches the current weather in Syracuse from WeatherAPI.com and prints the response.
// Never prints the key.
const key = process.env.WEATHER_KEY

if (!key) {
  console.error('Missing WEATHER_KEY in .env')
  process.exit(1)
}

const params = new URLSearchParams({ key, q: 'Syracuse,NY', aqi: 'no' })
const res = await fetch(`https://api.weatherapi.com/v1/current.json?${params}`)
const body = await res.json()

// WeatherAPI errors come back as { error: { code, message } } with a non-2xx status.
if (!res.ok) {
  console.error(`Weather request failed (${res.status}): ${body.error?.message ?? 'unknown error'}`)
  process.exit(1)
}
console.log(JSON.stringify(body, null, 2))
