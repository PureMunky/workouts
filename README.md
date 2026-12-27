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
- **Skills**: agility or acrobatics first in each strength session, with its own timer
- **Strength rounds**: the exercise list once, then tap each round as you finish
  it; a 60-second rest countdown starts automatically
- **Mark done**: each session has a Done checkbox; progress is saved per day in
  `localStorage`, and the week strip shows a green dot on days you did
- **The climb**: a game scored from your Garmin workouts (see below)
- **Week strip**: Mon to Sun at the bottom, tap a day to see it; arrows step day by day
- **Weather**: on run days, a quick "fine to go outside" or "consider the treadmill"
  note once you add your city (free Open-Meteo API, no key)

## The climb

Finished workouts take you up a mountain and earn gear. Missed ones cost height
and let the Slouch gain a step, and if it catches you it takes your newest gear.
The full rules are on the page under "How the climb works", and every number is
in `src/game/rules.js`.

- Only planned sessions are scored, extra workouts are not, and rest, sick and
  travel days cost nothing. A miss never asks for more or harder exercise.
- A day counts as missed only when Garmin was checked after noon the next day.
  Late syncs repair it, because the whole game is worked out again on each visit.
- Scoring starts on `GAME_START`, or on the day Garmin is first connected if
  that is later.
- Past days are scored against `src/plan.js`, so add new blocks to `PLANS` and
  leave the old ones in place.

### How results reach the page

`.github/workflows/check-garmin.yml` runs six times a day, asks Garmin's
Personal API which workouts were done, and saves `results.json` on the
`game-data` branch. The page reads that file.

**What is public:** for each date, how many main and mobility sessions were done
(0, 1 or 2), and when Garmin was last checked. Routes, times, distance, heart
rate and names are never saved or logged.

### Connect Garmin

1. On a computer, sign in to Garmin Connect on the web and open **Settings**,
   then **Personal API Key**. Create a key that lasts one year and copy it. It
   is shown once.
2. In this repo, open **Settings**, **Secrets and variables**, **Actions**, then
   **New repository secret**. Name it `GARMIN_API_KEY` and paste the key.
3. Open **Actions**, **Check Garmin**, **Run workflow**.

Garmin emails you about a week before the key expires. If Garmin is slow or down,
a check tries four times over about a minute and a half before it fails. GitHub
then emails you, and nothing counts as missed until checks work again.

### Tests

`node --test` runs the scoring against made-up histories. It needs no install.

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
│       ├── check-garmin.yml    # Reads finished workouts for the game
│       └── deploy.yml          # GitHub Actions deployment
├── scripts/
│   └── check-garmin.mjs        # What that workflow runs
├── test/                       # node --test
├── src/
│   ├── Widget.jsx              # Main widget (exposed via Module Federation)
│   ├── plan.js                 # Training plan(s) by date
│   ├── game/                   # The climb: rules, scoring, picture, panel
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
- `workoutsWidget:game:shelters` - Days you were sick, hurt or travelling
- `workoutsWidget:game:results` - The last results, for when you're offline
- `workoutsWidget:game:seen` - What the game last told you about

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
