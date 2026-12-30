# DoranDoran Travel Story

Plan a trip together, then watch your pixel family travel from stop to stop on a real map. Collect a stamp for each place you visit.

**[Download the bilingual app](https://github.com/meminsu/dorandoran-travel-story/releases/latest/download/dorandoran-story.html)** · [Original Korean edition](https://github.com/meminsu/dorandoran-travel-story/releases/download/v1.0.0/dorandoran-story.html) · [All releases](https://github.com/meminsu/dorandoran-travel-story/releases)

Open the downloaded HTML file in a modern browser. No installation, account, or API key is needed. Maps and weather require an internet connection.

![DoranDoran Travel Story home screen with the four-day Osaka family trip](docs/osaka.png)

## Choose your destination and language

Start in English or switch to Korean on the home screen. Choose Osaka, Macao or Bangkok for a sample itinerary, greeting and exchange rate. Open Guide for local forecasts, travel phrases and conversion to Korean won. Language changes preserve stamps and personal notes.

Exchange rates: [ExchangeRate-API](https://www.exchangerate-api.com). Car leg endpoints are sent to OSRM. Rail estimates use simplified [Japan MLIT N02-24 data](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html) and OpenFreeMap elsewhere.

## Take the Osaka tour

Select **Start trip** to explore the four-day Osaka itinerary. Use **Pause** and the arrows to move one leg at a time. Select a day or a numbered pin to jump to a stop. **Day route** shows all stops for the selected day. Car and rail paths are illustrative estimates, not navigation instructions. Missing routes use straight lines.

On phones, drag the divider or tap Schedule or Map to resize the panels. Stamp a stop to see your travelers jump with pixel sparkles. Each day shows its own stamp count.

## Make your own trip

1. Open **My trips → Copy current trip** to keep the original and start with a copy.
2. Set the title and departure date. Add days and stops, then choose a time and travel mode for each stop.
3. Tap the map or enter latitude and longitude to set a location. Editing the stop name alone does not move the pin.
4. Open **Family** to add travelers and change hairstyles, outfits, and colors.
5. At each stop, select **Stamp this stop**. Open **Passport** to see the places you have visited.

The map prefers names in the selected language. Weather cards show local daily highs and lows in Celsius, with clothing suggestions based on the rounded high. Forecasts are only available for dates covered by the provider.

## Storage and privacy

Trips stay in your browser. Before switching devices, moving the HTML file, or clearing browsing data, go to **My trips → Export file**. Use **Import file** to restore your trip. The JSON file contains traveler names and locations. Only share it with people you trust.

The app requests map tiles for the visible area and sends stop coordinates to Open-Meteo for forecasts. It does not upload your itinerary to this repository.

## Build from source

Use Node.js 22 or later. From the repository root, run:

```sh
npm ci
npm run build
```

Open `dist/index.html` in your browser. The output is a single portable HTML file. The English and Korean editions use the same trip file format. User-entered names and notes are kept in their original language.

## Credits and license

- The app code and original character designs are available under the [MIT License](LICENSE). The pixel landscape was generated for this project. This is an independent project, not affiliated with a game publisher.
- Some recolored and resized hairstyle and outfit layers come from [Kenney's Roguelike Character Pack](https://opengameart.org/content/roguelike-character-pack) (CC0).
- Maps: [OpenFreeMap](https://openfreemap.org), [OpenMapTiles](https://openmaptiles.org), and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL). Fallback imagery: [Geospatial Information Authority of Japan](https://maps.gsi.go.jp/development/ichiran.html) and [Esri](https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer).
- Weather: [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Check each provider's terms before commercial or high-volume use.
- Font: NeoDunggeunmo (SIL OFL 1.1). See [NOTICES.txt](NOTICES.txt) for third-party licenses.
