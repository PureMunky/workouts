# Daily Workout Widget

A React widget that shows **what to do today**, step by step. It follows a dated
training plan (`src/plan.js`) and falls back to the original seeded randomizer on
days no plan covers. Compatible with micro-frontend dashboards using Module Federation.

## Features

- **One screen for today**: today's main session in a highlighted card, with the
  time, roughly how long it takes, how hard to go, and numbered steps
- **Guided timer** for runs and stretching: shows what to do now, the countdown,
  what's next and the round you're on, and beeps/vibrates at each change
  (keeps the screen awake where the browser allows)
- **Strength rounds**: the exercise list once, then tap each round as you finish
  it; a 60-second rest countdown starts automatically
- **Mark done**: each session has a Done checkbox; progress is saved per day in
  `localStorage`, and the week strip shows a green dot on days you did
- **Week strip**: Mon to Sun at the bottom, tap a day to see it; arrows step day by day
- **Weather**: on run days, a quick "fine to go outside" or "consider the treadmill"
  note once you add your city (free Open-Meteo API, no key)

## Changing the plan

Plans live in `src/plan.js` as a list of `PLANS`, each with a `start`/`end`
date and a `sessionsFor(date, week)` function. Add a new block by adding a
plan to the list. Dates outside every plan use the randomizer in
`src/randomizer.js`.

### Randomizer activities (off-plan days)

- 🏃 Run, 🏊 Swim (summer only), 🏋️ Lift Weights, 🥊 Punching Bag
- 🧘 Yoga, 🏓 Table Tennis (recovery)

## Development

### Prerequisites
- Node.js 20+
- npm

### Installation

```bash
npm install
```

### Development Mode

Run the widget in standalone mode:

```bash
npm run dev
```

Visit http://localhost:5173 to see the widget.

### Build

Build for production:

```bash
npm run build
```

The built files will be in the `dist/` directory, including:
- `dist/assets/remoteEntry.js` - Module Federation entry point
- `dist/index.html` - Standalone application

### Preview Build

Preview the production build locally:

```bash
npm run preview
```

## Deployment

### GitHub Pages

This widget is configured for automatic deployment to GitHub Pages via GitHub Actions.

1. **Enable GitHub Pages**:
   - Go to repository Settings → Pages
   - Set Source to: **GitHub Actions**

2. **Deploy**:
   - Push to the `main` branch
   - GitHub Actions will automatically build and deploy
   - Widget will be available at: `https://USERNAME.github.io/workouts/`

## Dashboard Integration

### Adding to Micro-Frontend Dashboard

Once deployed, add the widget to your dashboard configuration:

```json
{
  "id": "workouts",
  "name": "Daily Workout",
  "url": "https://USERNAME.github.io/workouts",
  "scope": "workoutsWidget",
  "module": "./Widget",
  "props": {}
}
```

**Configuration Details:**
- `scope`: Must be `"workoutsWidget"` (matches `vite.config.js`)
- `module`: Must be `"./Widget"`
- `url`: Your GitHub Pages URL (without trailing slash)
- `props`: Optional properties to pass to the widget

## Weather Settings

### Setting Your Location

1. Tap "⚙️ Weather location" under the week strip
2. Enter your city name (e.g., "London", "New York", "Tokyo")
3. Tap "Save"
4. Weather forecasts will be fetched for the next 7 days

**Note**: Uses the free Open-Meteo API - no API key required!

### Weather-Based Recommendations

When running is scheduled, the widget will check weather conditions:

**Good for Outdoor Running** 🌤️:
- Temperature between 25°F and 95°F
- No rain or snow
- Wind speed under 25 mph

**Consider Treadmill** ⚠️:
- Temperature too extreme
- Rain or snow expected
- High winds

## Technical Details

### Module Federation

- **Name**: `workoutsWidget`
- **Exposed Module**: `./Widget` (from `src/Widget.jsx`)
- **Shared Dependencies**: React 18.3.1 (singleton)
- **Base Path**: `/workouts/` (matches GitHub repository name)

### File Structure

```
workouts/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions deployment
├── src/
│   ├── Widget.jsx              # Main widget (exposed via Module Federation)
│   ├── plan.js                 # Training plan(s) by date
│   ├── SegmentTimer.jsx        # Guided step-by-step timer
│   ├── randomizer.js           # Original randomizer, for off-plan days
│   ├── weather.js              # Open-Meteo weather helpers
│   ├── Widget.css              # Scoped widget styles
│   ├── App.jsx                 # Standalone wrapper for development
│   ├── App.css                 # Standalone app styles
│   ├── main.jsx                # Entry point
│   └── index.css               # Global styles
├── index.html                  # HTML template
├── vite.config.js              # Vite + Module Federation config
├── package.json                # Dependencies
├── .gitignore                  # Git ignore rules
└── README.md                   # This file
```

### Storage

The widget uses `localStorage` to persist:
- `workoutsWidget:weatherLocation` - User's city name
- `workoutsWidget:weatherLat` - Latitude for weather API
- `workoutsWidget:weatherLon` - Longitude for weather API
- `workoutsWidget:day:YYYY-MM-DD` - What you marked done that day

All storage keys are prefixed with `workoutsWidget:` to avoid conflicts.

### CSS Scoping

All CSS classes are prefixed with `workouts-widget-` to prevent style conflicts when embedded in dashboards.

## API Usage

### Open-Meteo APIs

The widget uses two free Open-Meteo APIs:

1. **Geocoding API**: Converts city names to coordinates
   - Endpoint: `https://geocoding-api.open-meteo.com/v1/search`
   - No API key required

2. **Weather Forecast API**: Fetches 7-day weather forecast
   - Endpoint: `https://api.open-meteo.com/v1/forecast`
   - Returns: temperature, precipitation, snowfall, wind speed
   - No API key required

## Browser Support

- Modern browsers with ES6+ support
- Tested on Chrome, Firefox, Safari, Edge

## License

MIT

## Contributing

Contributions welcome! Please open an issue or submit a pull request.

## Credits

Created by [Your Name]

Weather data provided by [Open-Meteo](https://open-meteo.com/)
