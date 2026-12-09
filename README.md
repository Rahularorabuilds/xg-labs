# xG Labs

Premier League 2026/27 stats: live table (overall, home, away), club pages, player leaderboards,
fixtures and results with match pages, and analytics (power rankings, expected points, chance-quality map).

All numbers are real. `npm run data` downloads the season from the public Fantasy Premier League
feed (no API key needed) into `public/data/season.json`; the site reads that file.

## Run it

    npm install
    npm run data      # refresh the season data
    npm run dev       # open http://localhost:5190

## Deploy

`.github/workflows/deploy.yml` refreshes the data every 3 hours and publishes to GitHub Pages.
Change the site name in `src/lib/brand.ts`.

Independent fan project, not affiliated with the Premier League or any club.
