# Personal Dashboard

A simple start page with live weather, a to-do list, and bookmarks.
Plain HTML, CSS and JavaScript. There is nothing to install and no build step.

## How to run

1. Unzip the folder.
2. Double-click `index.html` (it opens in your default browser).

That's it. An internet connection is needed only for the weather.

Optional: run it from a local server instead:

    python3 -m http.server 8000

Then open http://localhost:8000

## Features

- Greeting, date and live clock
- Weather for any city (Open-Meteo, free, no API key), with a °C/°F toggle and a "use my location" button
- To-do list: add, check off, delete, clear completed
- Bookmarks: add and remove your own links
- Light/dark mode (follows your system setting at first)
- Everything is saved in your browser (localStorage)

## Customize

- Default city: change `DEFAULT_PLACE` near the top of the weather section in `app.js`.
- Default bookmarks: edit `DEFAULT_BOOKMARKS` in `app.js`.
- Colors: edit the CSS variables at the top of `style.css`.

## Files

- `index.html`: page structure
- `style.css`: styling (light and dark themes)
- `app.js`: all the logic

## Tip: make it your browser's home page

Set the path to `index.html` (as a `file://` address) as your browser's homepage or new-tab page.
