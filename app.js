(function () {
  "use strict";

  /* ---------- Safe storage helpers ---------- */
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }
  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* storage unavailable: app still works for this session */
    }
  }
  function $(id) { return document.getElementById(id); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  }
  var theme = load("pd_theme", null);
  if (!theme) {
    theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyTheme(theme);
  $("theme-toggle").addEventListener("click", function () {
    theme = theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    save("pd_theme", theme);
  });

  /* ---------- Greeting, date, clock ---------- */
  function updateClock() {
    var now = new Date();
    var h = now.getHours();
    var greet = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
    $("greeting").textContent = greet + " 👋";
    $("date").textContent = now.toLocaleDateString(undefined, {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    });
    $("clock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  updateClock();
  setInterval(updateClock, 1000);

  /* ---------- Weather (Open-Meteo, no API key needed) ---------- */
  var WEATHER_CODES = {
    0: ["Clear sky", "☀️"], 1: ["Mainly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Overcast", "☁️"],
    45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
    51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
    56: ["Freezing drizzle", "🌧️"], 57: ["Freezing drizzle", "🌧️"],
    61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
    66: ["Freezing rain", "🌧️"], 67: ["Freezing rain", "🌧️"],
    71: ["Light snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"], 77: ["Snow grains", "❄️"],
    80: ["Rain showers", "🌦️"], 81: ["Rain showers", "🌧️"], 82: ["Violent showers", "⛈️"],
    85: ["Snow showers", "🌨️"], 86: ["Heavy snow showers", "❄️"],
    95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Thunderstorm with hail", "⛈️"]
  };

  var DEFAULT_PLACE = { name: "Kolkata", country: "India", latitude: 22.5726, longitude: 88.3639 };
  var place = load("pd_place", DEFAULT_PLACE);
  var unit = load("pd_unit", "c") === "f" ? "f" : "c";

  function setStatus(msg, isError) {
    var el = $("weather-status");
    el.textContent = msg;
    el.className = (isError ? "error" : "muted") + " small";
    el.hidden = !msg;
  }

  function fetchJson(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) { throw new Error("Request failed (" + res.status + ")"); }
      return res.json();
    });
  }

  function loadWeather() {
    if (!place) { return; }
    setStatus("Loading weather…", false);
    var url = "https://api.open-meteo.com/v1/forecast" +
      "?latitude=" + encodeURIComponent(place.latitude) +
      "&longitude=" + encodeURIComponent(place.longitude) +
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
      "&daily=temperature_2m_max,temperature_2m_min" +
      "&timezone=auto&forecast_days=1" +
      "&temperature_unit=" + (unit === "f" ? "fahrenheit" : "celsius") +
      "&wind_speed_unit=" + (unit === "f" ? "mph" : "kmh");

    fetchJson(url).then(function (data) {
      var c = data.current;
      var d = data.daily;
      if (!c || !d) { throw new Error("Unexpected weather response"); }
      var u = unit === "f" ? "°F" : "°C";
      var windU = unit === "f" ? " mph" : " km/h";
      var info = WEATHER_CODES[c.weather_code] || ["Unknown", "🌡️"];

      $("weather-icon").textContent = info[1];
      $("weather-temp").textContent = Math.round(c.temperature_2m) + u;
      $("weather-desc").textContent = info[0];
      $("weather-place").textContent = place.name + (place.country ? ", " + place.country : "");
      $("w-feels").textContent = Math.round(c.apparent_temperature) + u;
      $("w-humidity").textContent = Math.round(c.relative_humidity_2m) + "%";
      $("w-wind").textContent = Math.round(c.wind_speed_10m) + windU;
      $("w-range").textContent = Math.round(d.temperature_2m_max[0]) + "° / " + Math.round(d.temperature_2m_min[0]) + "°";

      $("weather-body").hidden = false;
      setStatus("", false);
    }).catch(function () {
      $("weather-body").hidden = true;
      setStatus("Couldn't load weather. Check your internet connection and try again.", true);
    });
  }

  function setUnit(next) {
    unit = next;
    save("pd_unit", unit);
    $("unit-c").classList.toggle("active", unit === "c");
    $("unit-f").classList.toggle("active", unit === "f");
    loadWeather();
  }
  $("unit-c").addEventListener("click", function () { setUnit("c"); });
  $("unit-f").addEventListener("click", function () { setUnit("f"); });
  $("unit-c").classList.toggle("active", unit === "c");
  $("unit-f").classList.toggle("active", unit === "f");

  $("weather-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("city-input").value.trim();
    if (!q) { return; }
    setStatus("Searching…", false);
    var url = "https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=" + encodeURIComponent(q);
    fetchJson(url).then(function (data) {
      if (!data.results || !data.results.length) {
        setStatus("No city found for “" + q + "”.", true);
        return;
      }
      var r = data.results[0];
      place = { name: r.name, country: r.country || "", latitude: r.latitude, longitude: r.longitude };
      save("pd_place", place);
      $("city-input").value = "";
      loadWeather();
    }).catch(function () {
      setStatus("Search failed. Check your internet connection.", true);
    });
  });

  $("locate-btn").addEventListener("click", function () {
    if (!navigator.geolocation) {
      setStatus("Geolocation isn't supported in this browser.", true);
      return;
    }
    setStatus("Finding your location…", false);
    navigator.geolocation.getCurrentPosition(function (pos) {
      place = { name: "Your location", country: "", latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      save("pd_place", place);
      loadWeather();
    }, function () {
      setStatus("Couldn't get your location (permission denied or unavailable).", true);
    }, { timeout: 10000 });
  });

  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000); // refresh every 15 minutes

  /* ---------- To-dos ---------- */
  var todos = load("pd_todos", []);
  if (!Array.isArray(todos)) { todos = []; }

  function renderTodos() {
    var list = $("todo-list");
    list.textContent = "";
    todos.forEach(function (t) {
      var li = document.createElement("li");
      if (t.done) { li.className = "done"; }

      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = "todo-" + t.id;
      cb.checked = !!t.done;
      cb.addEventListener("change", function () {
        t.done = cb.checked;
        save("pd_todos", todos);
        renderTodos();
      });

      var label = document.createElement("label");
      label.htmlFor = cb.id;
      label.textContent = t.text;

      var del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Delete task: " + t.text);
      del.addEventListener("click", function () {
        todos = todos.filter(function (x) { return x.id !== t.id; });
        save("pd_todos", todos);
        renderTodos();
      });

      li.appendChild(cb);
      li.appendChild(label);
      li.appendChild(del);
      list.appendChild(li);
    });

    var left = todos.filter(function (t) { return !t.done; }).length;
    $("todo-count").textContent = left + " left";
    $("todo-empty").hidden = todos.length > 0;
    $("clear-done").hidden = !todos.some(function (t) { return t.done; });
  }

  $("todo-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("todo-input");
    var text = input.value.trim();
    if (!text) { return; }
    todos.push({ id: uid(), text: text, done: false });
    save("pd_todos", todos);
    input.value = "";
    renderTodos();
  });

  $("clear-done").addEventListener("click", function () {
    todos = todos.filter(function (t) { return !t.done; });
    save("pd_todos", todos);
    renderTodos();
  });

  renderTodos();

  /* ---------- Bookmarks ---------- */
  var DEFAULT_BOOKMARKS = [
    { id: "d1", name: "Google", url: "https://www.google.com" },
    { id: "d2", name: "YouTube", url: "https://www.youtube.com" },
    { id: "d3", name: "GitHub", url: "https://github.com" },
    { id: "d4", name: "Wikipedia", url: "https://www.wikipedia.org" },
    { id: "d5", name: "Claude", url: "https://claude.ai" }
  ];
  var bookmarks = load("pd_bookmarks", null);
  if (!Array.isArray(bookmarks)) { bookmarks = DEFAULT_BOOKMARKS.slice(); }

  function normalizeUrl(input) {
    var value = input.trim();
    if (!value) { return null; }
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) { value = "https://" + value; }
    try {
      var u = new URL(value);
      if (u.protocol !== "http:" && u.protocol !== "https:") { return null; }
      if (u.hostname.indexOf(".") === -1 && u.hostname !== "localhost") { return null; }
      return u.href;
    } catch (e) {
      return null;
    }
  }

  function renderBookmarks() {
    var list = $("bm-list");
    list.textContent = "";
    bookmarks.forEach(function (b) {
      var li = document.createElement("li");

      var a = document.createElement("a");
      a.href = b.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";

      var fav = document.createElement("span");
      fav.className = "fav";
      fav.textContent = (b.name.charAt(0) || "?").toUpperCase();

      var name = document.createElement("span");
      name.className = "name";
      name.textContent = b.name;

      a.appendChild(fav);
      a.appendChild(name);

      var del = document.createElement("button");
      del.type = "button";
      del.className = "del";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Remove bookmark: " + b.name);
      del.addEventListener("click", function () {
        bookmarks = bookmarks.filter(function (x) { return x.id !== b.id; });
        save("pd_bookmarks", bookmarks);
        renderBookmarks();
      });

      li.appendChild(a);
      li.appendChild(del);
      list.appendChild(li);
    });
  }

  $("bm-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("bm-error");
    var name = $("bm-name").value.trim();
    var url = normalizeUrl($("bm-url").value);
    if (!name) { return; }
    if (!url) {
      err.textContent = "Please enter a valid web address, like example.com";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    bookmarks.push({ id: uid(), name: name, url: url });
    save("pd_bookmarks", bookmarks);
    $("bm-name").value = "";
    $("bm-url").value = "";
    renderBookmarks();
  });

  renderBookmarks();
})();
