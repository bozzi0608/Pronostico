(() => {
  const form = document.getElementById("searchForm");
  const cityInput = document.getElementById("cityInput");

  const statusEl = document.getElementById("status");
  const currentEl = document.getElementById("current");
  const forecastEl = document.getElementById("forecast");

  const placeEl = document.getElementById("place");
  const tempEl = document.getElementById("temp");
  const descEl = document.getElementById("desc");
  const updatedEl = document.getElementById("updated");

  const apparentEl = document.getElementById("apparent");
  const humidityEl = document.getElementById("humidity");
  const windEl = document.getElementById("wind");
  const uvEl = document.getElementById("uv");

  function setStatus(msg, type = "") {
    statusEl.className = "status" + (type ? ` ${type}` : "");
    statusEl.textContent = msg || "";
  }

  function showCurrent(show) {
    currentEl.classList.toggle("hidden", !show);
  }

  const DOW = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  function fmtTemp(n) {
    if (!Number.isFinite(n)) return "—";
    return `${Math.round(n)}°`;
  }

  function fmtDateISO(iso) {
    // iso yyyy-mm-dd
    const [y, m, d] = iso.split("-").map(Number);
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
  }

  function dowFromISO(iso) {
    const dt = new Date(iso + "T00:00:00");
    return DOW[dt.getDay()];
  }

  function wmoToEmoji(code) {
    // mapeo simple Open-Meteo WMO codes
    if (code === 0) return "☀️";
    if (code === 1 || code === 2) return "🌤️";
    if (code === 3) return "☁️";
    if (code === 45 || code === 48) return "🌫️";
    if (code === 51 || code === 53 || code === 55) return "🌦️";
    if (code === 56 || code === 57) return "🌧️";
    if (code === 61 || code === 63 || code === 65) return "🌧️";
    if (code === 66 || code === 67) return "🌧️";
    if (code === 71 || code === 73 || code === 75) return "❄️";
    if (code === 77) return "🌨️";
    if (code === 80 || code === 81 || code === 82) return "🌧️";
    if (code === 85 || code === 86) return "🌨️";
    if (code === 95) return "⛈️";
    if (code === 96 || code === 99) return "⛈️";
    return "🌡️";
  }

  function wmoToText(code) {
    const map = {
      0: "Despejado",
      1: "Mayormente despejado",
      2: "Parcialmente nublado",
      3: "Nublado",
      45: "Niebla",
      48: "Niebla helada",
      51: "Llovizna leve",
      53: "Llovizna",
      55: "Llovizna intensa",
      56: "Llovizna helada",
      57: "Llovizna helada intensa",
      61: "Lluvia leve",
      63: "Lluvia",
      65: "Lluvia intensa",
      66: "Lluvia helada",
      67: "Lluvia helada intensa",
      71: "Nieve leve",
      73: "Nieve",
      75: "Nieve intensa",
      77: "Granizo",
      80: "Chubascos leves",
      81: "Chubascos",
      82: "Chubascos fuertes",
      85: "Nieve (chubascos) leve",
      86: "Nieve (chubascos) fuerte",
      95: "Tormenta",
      96: "Tormenta con granizo",
      99: "Tormenta fuerte con granizo"
    };
    return map[code] || `Código ${code}`;
  }

  async function geocodeCity(query) {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=es&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("No se pudo buscar la ciudad.");
    const data = await res.json();
    const best = data?.results?.[0];
    if (!best) return null;
    return best; // { name, country, admin1, latitude, longitude, timezone, ...}
  }

  async function fetchWeather(lat, lon, timezone) {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${encodeURIComponent(lat)}` +
      `&longitude=${encodeURIComponent(lon)}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max` +
      `&timezone=${encodeURIComponent(timezone || "auto")}`;

    const res = await fetch(url);
    if (!res.ok) throw new Error("No se pudo obtener el clima.");
    return res.json();
  }

  function renderWeather(place, weather) {
    const cur = weather.current;
    const daily = weather.daily;

    placeEl.textContent = place;
    tempEl.textContent = fmtTemp(cur.temperature_2m);
    descEl.textContent = `${wmoToEmoji(cur.weather_code)} ${wmoToText(cur.weather_code)}`;

    apparentEl.textContent = fmtTemp(cur.apparent_temperature);
    humidityEl.textContent = `${Math.round(cur.relative_humidity_2m)}%`;
    windEl.textContent = `${Math.round(cur.wind_speed_10m)} km/h`;

    // UV máximo del día 0
    const uv0 = Array.isArray(daily.uv_index_max) ? daily.uv_index_max[0] : null;
    uvEl.textContent = uv0 == null ? "—" : `${Math.round(uv0)}`;

    // updated
    updatedEl.textContent = `Actualizado: ${cur.time?.replace("T", " ")} (${weather.timezone})`;

    // forecast cards
    forecastEl.innerHTML = "";
    const days = daily.time?.slice(0, 7) || [];
    for (let i = 0; i < days.length; i++) {
      const dateISO = days[i];
      const code = daily.weather_code?.[i];
      const tmax = daily.temperature_2m_max?.[i];
      const tmin = daily.temperature_2m_min?.[i];

      const div = document.createElement("div");
      div.className = "day";
      div.innerHTML = `
        <div class="dow">${dowFromISO(dateISO)}</div>
        <div class="date">${fmtDateISO(dateISO)}</div>
        <div class="icon" title="${wmoToText(code)}">${wmoToEmoji(code)}</div>
        <div class="range">
          <span class="max">${fmtTemp(tmax)}</span>
          <span class="min">${fmtTemp(tmin)}</span>
        </div>
      `;
      forecastEl.appendChild(div);
    }

    showCurrent(true);
  }

  async function runSearch(city) {
    setStatus("Buscando ciudad…");
    showCurrent(false);
    forecastEl.innerHTML = "";

    const found = await geocodeCity(city);
    if (!found) {
      setStatus("No encontré esa ciudad. Probá con otro nombre (ej: 'Rosario, AR').", "error");
      return;
    }

    const place = [found.name, found.admin1, found.country].filter(Boolean).join(", ");
    setStatus("Obteniendo clima…");

    const weather = await fetchWeather(found.latitude, found.longitude, found.timezone || "auto");
    renderWeather(place, weather);
    setStatus("Listo ✅", "ok");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const city = cityInput.value.trim();
    if (!city) {
      setStatus("Escribí una ciudad para buscar.", "error");
      return;
    }

    try {
      await runSearch(city);
    } catch (err) {
      console.error(err);
      setStatus(err?.message || "Error inesperado.", "error");
      showCurrent(false);
      forecastEl.innerHTML = "";
    }
  });

  // demo inicial (opcional)
  cityInput.value = "Buenos Aires";
  runSearch("Buenos Aires").catch(() => {});
})();
