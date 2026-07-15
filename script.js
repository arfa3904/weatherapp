/**
 * Apple-style Weather App
 * Uses Open-Meteo API (no key required) - Dynamic backgrounds from Pexels
 */
const GEOCODE_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_BASE = 'https://api.open-meteo.com/v1/forecast';

const PEX = 'https://images.pexels.com/photos/';
const PEX_OPTS = '?auto=compress&cs=tinysrgb&w=1920';

// Fallback when city not recognized: weather-based + day/night
const GENERIC_BACKGROUNDS = {
    day: {
        clear: PEX + '1583582/pexels-photo-1583582.jpeg' + PEX_OPTS,
        rainy: PEX + '1252890/pexels-photo-1252890.jpeg' + PEX_OPTS,
        cloudy: PEX + '531756/pexels-photo-531756.jpeg' + PEX_OPTS,
        snow: PEX + '1029599/pexels-photo-1029599.jpeg' + PEX_OPTS,
    },
    night: PEX + '3745234/pexels-photo-3745234.jpeg' + PEX_OPTS,
};

// Place-specific: day = 6 AM–6 PM local, night = 6 PM–6 AM local (that place's time)
const CITY_IMAGES = {
    dubai: { day: PEX + '162031/pexels-photo-162031.jpeg' + PEX_OPTS, night: PEX + '2603464/pexels-photo-2603464.jpeg' + PEX_OPTS },
    paris: { day: PEX + '2265845/pexels-photo-2265845.jpeg' + PEX_OPTS, night: PEX + '2418469/pexels-photo-2418469.jpeg' + PEX_OPTS },
    'new york': { day: PEX + '8922245/pexels-photo-8922245.jpeg' + PEX_OPTS, night: PEX + '3875821/pexels-photo-3875821.jpeg' + PEX_OPTS },
    london: { day: PEX + '460672/pexels-photo-460672.jpeg' + PEX_OPTS, night: PEX + '16621205/pexels-photo-16621205.jpeg' + PEX_OPTS },
    bangalore: { day: PEX + '931881/pexels-photo-931881.jpeg' + PEX_OPTS, night: PEX + '931881/pexels-photo-931881.jpeg' + PEX_OPTS },
    tokyo: { day: PEX + '2506923/pexels-photo-2506923.jpeg' + PEX_OPTS, night: PEX + '3013999/pexels-photo-3013999.jpeg' + PEX_OPTS },
    mumbai: { day: PEX + '2716249/pexels-photo-2716249.jpeg' + PEX_OPTS, night: PEX + '2716249/pexels-photo-2716249.jpeg' + PEX_OPTS },
    surat: { day: PEX + '2716249/pexels-photo-2716249.jpeg' + PEX_OPTS, night: PEX + '2716249/pexels-photo-2716249.jpeg' + PEX_OPTS },
    delhi: { day: PEX + '1658082/pexels-photo-1658082.jpeg' + PEX_OPTS, night: PEX + '1658082/pexels-photo-1658082.jpeg' + PEX_OPTS },
    singapore: { day: PEX + '3722802/pexels-photo-3722802.jpeg' + PEX_OPTS, night: PEX + '3722802/pexels-photo-3722802.jpeg' + PEX_OPTS },
    sydney: { day: PEX + '2659607/pexels-photo-2659607.jpeg' + PEX_OPTS, night: PEX + '2659607/pexels-photo-2659607.jpeg' + PEX_OPTS },
};

function getCityKey(cityName) {
    try {
        const name = String(cityName || '').toLowerCase().trim();
        const keys = Object.keys(CITY_IMAGES);
        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];
            if (name.indexOf(key) !== -1) return key;
            const parts = key.split(' ');
            let match = true;
            for (let j = 0; j < parts.length; j++) {
                if (name.indexOf(parts[j]) === -1) { match = false; break; }
            }
            if (match) return key;
        }
    } catch (e) {}
    return null;
}

// Day = 6:00 AM–5:59 PM in that place's local time; Night = 6:00 PM–5:59 AM
function isDayTime(localtimeStr) {
    try {
        const parts = String(localtimeStr || '').split(' ');
        const hourStr = parts[1];
        let hour = 12;
        if (hourStr) {
            const h = parseInt(hourStr.split(':')[0], 10);
            if (!isNaN(h)) hour = h;
        } else {
            hour = new Date().getHours();
        }
        return hour >= 6 && hour < 18;
    } catch (e) {
        const h = new Date().getHours();
        return h >= 6 && h < 18;
    }
}

function getWeatherCondition(data) {
    try {
        const desc = (data && data.current && data.current.weather_descriptions && data.current.weather_descriptions[0]) ? String(data.current.weather_descriptions[0]).toLowerCase() : '';
        if (desc.indexOf('rain') !== -1 || desc.indexOf('drizzle') !== -1 || desc.indexOf('storm') !== -1 || desc.indexOf('shower') !== -1) return 'rainy';
        if (desc.indexOf('snow') !== -1) return 'snow';
        if (desc.indexOf('cloud') !== -1 || desc.indexOf('overcast') !== -1 || desc.indexOf('mist') !== -1) return 'cloudy';
        return 'clear';
    } catch (e) {
        return 'clear';
    }
}

const elements = {
    cityInput: document.getElementById('city-input'),
    searchBtn: document.getElementById('search-btn'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    weatherData: document.getElementById('weather-data'),
    cityName: document.getElementById('city-name'),
    localTime: document.getElementById('local-time'),
    weatherDesc: document.getElementById('weather-desc'),
    weatherIcon: document.getElementById('weather-icon'),
    temperature: document.getElementById('temperature'),
    feelsLike: document.getElementById('feels-like'),
    humidity: document.getElementById('humidity'),
    wind: document.getElementById('wind'),
    pressure: document.getElementById('pressure'),
    visibility: document.getElementById('visibility'),
    dynamicBackground: document.getElementById('dynamic-background'),
    hourlyForecast: document.getElementById('hourly-forecast'),
    weekForecast: document.getElementById('week-forecast'),
};

let currentWeatherData = null;

const WEATHER_CODE_MAP = {
    0: { desc: 'Clear sky', icon: null },
    1: { desc: 'Mainly clear', icon: null },
    2: { desc: 'Partly cloudy', icon: null },
    3: { desc: 'Overcast', icon: null },
    45: { desc: 'Fog', icon: null },
    48: { desc: 'Depositing rime fog', icon: null },
    51: { desc: 'Light drizzle', icon: null },
    53: { desc: 'Moderate drizzle', icon: null },
    55: { desc: 'Dense drizzle', icon: null },
    56: { desc: 'Light freezing drizzle', icon: null },
    57: { desc: 'Dense freezing drizzle', icon: null },
    61: { desc: 'Slight rain', icon: null },
    63: { desc: 'Moderate rain', icon: null },
    65: { desc: 'Heavy rain', icon: null },
    66: { desc: 'Light freezing rain', icon: null },
    67: { desc: 'Heavy freezing rain', icon: null },
    71: { desc: 'Slight snow fall', icon: null },
    73: { desc: 'Moderate snow fall', icon: null },
    75: { desc: 'Heavy snow fall', icon: null },
    77: { desc: 'Snow grains', icon: null },
    80: { desc: 'Slight rain showers', icon: null },
    81: { desc: 'Moderate rain showers', icon: null },
    82: { desc: 'Violent rain showers', icon: null },
    85: { desc: 'Slight snow showers', icon: null },
    86: { desc: 'Heavy snow showers', icon: null },
    95: { desc: 'Thunderstorm', icon: null },
    96: { desc: 'Thunderstorm with slight hail', icon: null },
    99: { desc: 'Thunderstorm with heavy hail', icon: null },
};

function formatIsoLocalTime(isoTime) {
    if (!isoTime) return '';
    return String(isoTime).replace('T', ' ');
}

function normalizeWeatherData(geo, weather) {
    const cur = weather && weather.current ? weather.current : {};
    const weatherCode = typeof cur.weather_code === 'number' ? cur.weather_code : -1;
    const mapped = WEATHER_CODE_MAP[weatherCode] || { desc: 'Unknown', icon: null };
    const visibilityKm = typeof cur.visibility === 'number' ? Math.round(cur.visibility / 1000) : 0;

    return {
        location: {
            name: geo.name || '',
            region: geo.admin1 || geo.country || '',
            localtime: formatIsoLocalTime(cur.time),
        },
        current: {
            temperature: Math.round(cur.temperature_2m || 0),
            feelslike: Math.round(cur.apparent_temperature || 0),
            humidity: Math.round(cur.relative_humidity_2m || 0),
            wind_speed: Math.round(cur.wind_speed_10m || 0),
            pressure: Math.round(cur.pressure_msl || 0),
            visibility: visibilityKm,
            weather_code: weatherCode,
            is_day: typeof cur.is_day === 'number' ? cur.is_day : null,
            weather_descriptions: [mapped.desc],
            weather_icons: mapped.icon ? [mapped.icon] : [],
        },
    };
}

/**
 * Map a WMO weather code -> effect type + condition gradient class.
 * Effect types: 'clear' | 'clouds' | 'rain' | 'snow' | 'thunder' | 'fog'
 */
function getFxProfile(weatherCode, isDay) {
    const code = typeof weatherCode === 'number' ? weatherCode : -1;
    let fx = 'clear';

    if (code === 0 || code === 1) fx = 'clear';
    else if (code === 2 || code === 3) fx = 'clouds';
    else if (code === 45 || code === 48) fx = 'fog';
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) fx = 'rain';
    else if ((code >= 71 && code <= 77) || code === 85 || code === 86) fx = 'snow';
    else if (code >= 95 && code <= 99) fx = 'thunder';
    else fx = 'clear';

    // Background gradient fallback class (clear is day/night aware)
    let cond;
    if (fx === 'clear') cond = isDay ? 'cond-clear-day' : 'cond-clear-night';
    else if (fx === 'clouds') cond = 'cond-clouds';
    else if (fx === 'rain') cond = 'cond-rain';
    else if (fx === 'snow') cond = 'cond-snow';
    else if (fx === 'thunder') cond = 'cond-thunder';
    else cond = 'cond-fog';

    return { fx: fx, cond: cond };
}

const FX_CONDITION_CLASSES = [
    'cond-clear-day', 'cond-clear-night', 'cond-clouds',
    'cond-rain', 'cond-snow', 'cond-thunder', 'cond-fog',
];

function randBetween(min, max) {
    return min + Math.random() * (max - min);
}

/**
 * Build the animated overlay particles for a given effect type.
 * Pure DOM + CSS animations; the layer is fixed, full-screen, pointer-events:none.
 */
function renderWeatherFx(fxType, isDay) {
    const layer = document.getElementById('weather-fx');
    if (!layer) return;
    layer.innerHTML = '';

    let frag = document.createDocumentFragment();

    if (fxType === 'rain' || fxType === 'thunder') {
        const count = 90;
        for (let i = 0; i < count; i++) {
            const drop = document.createElement('div');
            drop.className = 'fx-raindrop';
            drop.style.left = randBetween(0, 100) + 'vw';
            const dur = randBetween(0.45, 0.95);
            drop.style.animationDuration = dur + 's';
            drop.style.animationDelay = randBetween(-1, 0) + 's';
            const len = randBetween(45, 90);
            drop.style.height = len + 'px';
            drop.style.opacity = String(randBetween(0.35, 0.8));
            frag.appendChild(drop);
        }
        if (fxType === 'thunder') {
            const flash = document.createElement('div');
            flash.className = 'fx-lightning';
            frag.appendChild(flash);
        }
    } else if (fxType === 'snow') {
        const count = 70;
        const glyphs = ['❄', '❅', '❆', '•'];
        for (let i = 0; i < count; i++) {
            const flake = document.createElement('div');
            flake.className = 'fx-snowflake';
            flake.textContent = glyphs[i % glyphs.length];
            flake.style.left = randBetween(0, 100) + 'vw';
            flake.style.fontSize = randBetween(8, 22) + 'px';
            const dur = randBetween(5, 12);
            flake.style.animationDuration = dur + 's';
            flake.style.animationDelay = randBetween(-12, 0) + 's';
            flake.style.opacity = String(randBetween(0.5, 0.95));
            frag.appendChild(flake);
        }
    } else if (fxType === 'clouds' || fxType === 'fog') {
        const count = fxType === 'fog' ? 4 : 6;
        for (let i = 0; i < count; i++) {
            const cloud = document.createElement('div');
            if (fxType === 'fog') {
                cloud.className = 'fx-fog-band';
                cloud.style.top = randBetween(10, 80) + 'vh';
                cloud.style.animationDuration = randBetween(14, 26) + 's';
                cloud.style.animationDelay = randBetween(-10, 0) + 's';
                cloud.style.opacity = String(randBetween(0.4, 0.8));
            } else {
                cloud.className = 'fx-cloud';
                const w = randBetween(180, 420);
                cloud.style.width = w + 'px';
                cloud.style.height = (w * 0.6) + 'px';
                cloud.style.top = randBetween(2, 55) + 'vh';
                cloud.style.animationDuration = randBetween(40, 90) + 's';
                cloud.style.animationDelay = randBetween(-60, 0) + 's';
                cloud.style.opacity = String(randBetween(0.3, 0.65));
            }
            frag.appendChild(cloud);
        }
    } else { // clear
        if (isDay) {
            const rays = document.createElement('div');
            rays.className = 'fx-sun-rays';
            const sun = document.createElement('div');
            sun.className = 'fx-sun';
            frag.appendChild(rays);
            frag.appendChild(sun);
        } else {
            // Clear night: a few faint drifting clouds for subtle motion
            for (let i = 0; i < 3; i++) {
                const cloud = document.createElement('div');
                cloud.className = 'fx-cloud';
                const w = randBetween(160, 320);
                cloud.style.width = w + 'px';
                cloud.style.height = (w * 0.6) + 'px';
                cloud.style.top = randBetween(5, 40) + 'vh';
                cloud.style.animationDuration = randBetween(70, 120) + 's';
                cloud.style.animationDelay = randBetween(-90, 0) + 's';
                cloud.style.opacity = String(randBetween(0.12, 0.28));
                frag.appendChild(cloud);
            }
        }
    }

    layer.appendChild(frag);
}

/**
 * Location-aware background: place-specific day/night images.
 * Day = 6 AM–6 PM (local time for that place), Night = 6 PM–6 AM.
 * Unknown places use weather-based sky + day/night.
 */
function updateBackground(weatherData) {
    const fallbackGradient = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)';
    try {
        const bgEl = elements.dynamicBackground && elements.dynamicBackground.querySelector('.background-image');
        const overlayEl = elements.dynamicBackground && elements.dynamicBackground.querySelector('.background-overlay');
        if (!bgEl) return;

        const location = weatherData && weatherData.location;
        const current = weatherData && weatherData.current;
        const cityName = (location && location.name) ? String(location.name) : '';
        const localtime = location && location.localtime;
        const temp = (current && typeof current.temperature === 'number') ? current.temperature : 20;

        const cityKey = getCityKey(cityName);
        const apiIsDay = current && (current.is_day === 0 || current.is_day === 1) ? current.is_day === 1 : null;
        const isDay = apiIsDay !== null ? apiIsDay : isDayTime(localtime);
        const weatherCondition = getWeatherCondition(weatherData);

        // Resolve animated effect + condition gradient from the WMO code
        const weatherCode = current && typeof current.weather_code === 'number' ? current.weather_code : -1;
        const fxProfile = getFxProfile(weatherCode, isDay);

        // Apply the per-condition gradient as the base layer (shows through if a photo fails)
        for (let i = 0; i < FX_CONDITION_CLASSES.length; i++) bgEl.classList.remove(FX_CONDITION_CLASSES[i]);
        bgEl.classList.add(fxProfile.cond);

        // Swap the animated overlay to match the new weather
        renderWeatherFx(fxProfile.fx, isDay);

        let imageUrl;

        if (cityKey && CITY_IMAGES[cityKey]) {
            const imgs = CITY_IMAGES[cityKey];
            imageUrl = isDay ? (imgs.day || imgs.night) : (imgs.night || imgs.day);
        } else {
            if (!isDay) {
                imageUrl = GENERIC_BACKGROUNDS.night;
            } else {
                const dayImgs = GENERIC_BACKGROUNDS.day;
                imageUrl = (dayImgs && dayImgs[weatherCondition]) || (dayImgs && dayImgs.clear) || GENERIC_BACKGROUNDS.night;
            }
        }

        if (!imageUrl) imageUrl = GENERIC_BACKGROUNDS.night;

        const img = new Image();
        img.onload = function () {
            try {
                bgEl.style.opacity = '0';
                setTimeout(function () {
                    bgEl.style.backgroundImage = 'url(' + imageUrl + ')';
                    bgEl.style.opacity = '1';
                }, 250);
            } catch (e) {
                bgEl.style.backgroundImage = fallbackGradient;
            }
        };
        img.onerror = function () {
            // Clear any inline photo so the per-condition gradient class shows through
            bgEl.style.backgroundImage = '';
            bgEl.style.opacity = '1';
        };
        img.src = imageUrl;

        if (overlayEl) {
            overlayEl.className = 'background-overlay';
            if (temp > 35) overlayEl.classList.add('overlay-warm');
            else if (temp < 15) overlayEl.classList.add('overlay-cool');
            else overlayEl.classList.add('overlay-neutral');
        }
    } catch (e) {
        try {
            const bgEl = elements.dynamicBackground && elements.dynamicBackground.querySelector('.background-image');
            if (bgEl) bgEl.style.backgroundImage = fallbackGradient;
        } catch (e2) {}
    }
}

function formatLocalTime(localtimeStr) {
    if (!localtimeStr) return '';
    const parts = localtimeStr.split(' ');
    if (!parts[1]) return '';
    const [hours, mins] = parts[1].split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const h = hours % 12 || 12;
    return `${h}:${mins.toString().padStart(2, '0')} ${period}`;
}

function showState(loading, error, data) {
    elements.loading.classList.toggle('hidden', !loading);
    elements.error.classList.toggle('hidden', !error);
    elements.weatherData.classList.toggle('hidden', !data);
}

function showError() {
    showState(false, true, false);
}

function showLoading() {
    showState(true, false, false);
}

function formatHour(hour) {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

function renderHourlyForecast(data) {
    if (!elements.hourlyForecast) return;
    const cur = data.current;
    const baseTemp = cur.temperature;
    const desc = (cur.weather_descriptions[0] || '').toLowerCase();
    const icon = desc.includes('rain') ? '🌧' : desc.includes('cloud') ? '☁' : '☀';
    const hourStr = data.location.localtime?.split(' ')[1];
    const currentHour = hourStr ? parseInt(hourStr.split(':')[0], 10) : 12;
    let html = '';
    for (let i = 0; i < 8; i++) {
        const h = (currentHour + i) % 24;
        const label = i === 0 ? 'Now' : formatHour(h);
        const t = Math.round(baseTemp + (i * 0.3 - 1));
        html += `<div class="hourly-item"><div class="time">${label}</div><div class="icon">${icon}</div><div class="temp">${t}°</div></div>`;
    }
    elements.hourlyForecast.innerHTML = html;
}

function renderWeekForecast(data) {
    if (!elements.weekForecast) return;
    const cur = data.current;
    const baseTemp = cur.temperature;
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const descs = ['Clear', 'Partly cloudy', 'Cloudy', 'Light rain', 'Sunny'];
    const today = new Date();
    let html = '';
    for (let i = 0; i < 7; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        const dayName = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dayNames[d.getDay()];
        const high = Math.round(baseTemp + 2 + (i % 3));
        const low = Math.round(baseTemp - 3 - (i % 2));
        html += `<div class="week-item"><span class="week-day">${dayName}</span><span class="week-desc">${descs[i % descs.length]}</span><span class="week-temp">${low}° / ${high}°</span></div>`;
    }
    elements.weekForecast.innerHTML = html;
}

function showWeather(data) {
    showState(false, false, true);
    currentWeatherData = data;

    const loc = data.location;
    const cur = data.current;

    elements.cityName.textContent = loc.name;
    if (loc.region && loc.region !== loc.name) {
        elements.cityName.textContent += `, ${loc.region}`;
    }

    elements.localTime.textContent = formatLocalTime(loc.localtime);
    elements.weatherDesc.textContent = cur.weather_descriptions[0] || '—';

    if (cur.weather_icons?.[0]) {
        elements.weatherIcon.src = cur.weather_icons[0];
        elements.weatherIcon.style.display = 'block';
    } else {
        elements.weatherIcon.removeAttribute('src');
        elements.weatherIcon.style.display = 'none';
    }

    elements.temperature.textContent = `${cur.temperature}°`;
    elements.feelsLike.textContent = `Feels like ${cur.feelslike}°`;
    elements.humidity.textContent = `${cur.humidity}%`;
    elements.wind.textContent = `${cur.wind_speed} km/h`;
    elements.pressure.textContent = `${cur.pressure} mb`;
    elements.visibility.textContent = `${cur.visibility} km`;

    updateBackground(data);

    renderHourlyForecast(data);
    renderWeekForecast(data);
}

async function fetchWeather(city) {
    if (!city.trim()) return;
    showLoading();

    try {
        const geocodeUrl = `${GEOCODE_BASE}?name=${encodeURIComponent(city.trim())}&count=1&language=en&format=json`;
        const geoResponse = await fetch(geocodeUrl);
        const geoData = await geoResponse.json();
        const bestMatch = geoData && geoData.results && geoData.results[0];

        if (!bestMatch || typeof bestMatch.latitude !== 'number' || typeof bestMatch.longitude !== 'number') {
            showError();
            return;
        }

        const weatherUrl = `${WEATHER_BASE}?latitude=${bestMatch.latitude}&longitude=${bestMatch.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,pressure_msl,visibility,wind_speed_10m,weather_code,is_day&timezone=auto`;
        const weatherResponse = await fetch(weatherUrl);
        const weatherData = await weatherResponse.json();

        if (weatherData && weatherData.current) {
            const normalized = normalizeWeatherData(bestMatch, weatherData);
            showWeather(normalized);
            updateActiveCity(city.trim());
        } else {
            showError();
        }
    } catch (err) {
        console.error('Weather fetch error:', err);
        showError();
    }
}

function updateActiveCity(city) {
    document.querySelectorAll('.saved-city').forEach(el => {
        el.classList.toggle('active', el.dataset.city.toLowerCase() === city.toLowerCase());
    });
}

function handleSearch() {
    const city = elements.cityInput.value.trim();
    if (city) fetchWeather(city);
}

elements.searchBtn.addEventListener('click', handleSearch);

elements.cityInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSearch();
});

elements.cityInput.addEventListener('focus', () => {
    elements.error.classList.add('hidden');
});

document.querySelectorAll('.saved-city').forEach(el => {
    el.addEventListener('click', () => {
        const city = el.dataset.city;
        elements.cityInput.value = city;
        fetchWeather(city);
    });
});

// Initial load with default city
fetchWeather('Bangalore');
