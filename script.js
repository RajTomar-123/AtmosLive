const cityInput = document.querySelector(".city-input");
const searchBtn = document.querySelector(".search-btn");
const locationBtn = document.querySelector(".location-btn");

const currentWeatherDiv = document.querySelector(".current-weather");
const weatherCardsDiv = document.querySelector(".weather-cards");
const hourlyCardsDiv = document.querySelector(".hourly-cards");
const extraInfoDiv = document.querySelector(".extra-info");

const searchHistoryList = document.querySelector(".search-history");

const celsiusBtn = document.getElementById("celsius");
const fahrenheitBtn = document.getElementById("fahrenheit");

const mapInfoDiv = document.querySelector(".map-info");
let currentTemp = "";
let currentWind = "";
let currentCondition = "";

let tempUnit = "C";
let weatherData = null;
let cityNameGlobal = "";

let sunriseTime = "";
let sunsetTime = "";
let airQualityLevel = "";

let tempChart;

const navLinks = document.querySelectorAll(".nav-link");
const pages = document.querySelectorAll(".page");
function showPage(pageId) {
    pages.forEach(function (page) {
        page.style.display = "none";
    });
    document.getElementById(pageId).style.display = "block";
    navLinks.forEach(function (link) {
        link.classList.remove("active");
    });
    document
        .querySelector(
            `[data-page="${pageId}"]`
        )
        .classList.add("active");
}

navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
        let page =
            this.getAttribute("data-page");
        showPage(page);
    });
});

/* default page */
showPage("home");

/* TEMPERATURE CONVERSION */
function convertTemp(tempK) {
    let c = tempK - 273.15;
    if (tempUnit === "C") {
        return c.toFixed(1) + "°C";
    }
    return ((c * 9 / 5) + 32).toFixed(1) + "°F";
}

function renderChart() {
    if (!weatherData) return;
    const labels = [];
    const temps = [];
    weatherData.list.slice(0, 8).forEach(item => {
        labels.push(item.dt_txt.split(" ")[1].slice(0, 5));
        let c = item.main.temp - 273.15;
        temps.push(
            tempUnit === "C"
                ? c.toFixed(1)
                : ((c * 9 / 5) + 32).toFixed(1)
        );
    });
    const ctx = document.getElementById("tempChart");
    if (!ctx) return;
    if (tempChart) tempChart.destroy();
    tempChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: `Temperature (°${tempUnit})`,
                data: temps,
                borderWidth: 2,
                tension: 0.4
            }]
        },
        options: {
            plugins: {
                legend: {
                    labels: {
                        color: "white"  
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: "white"  
                    },
                    grid: {
                        color: "rgba(255,255,255,0.2)"
                    }
                },
                y: {
                    ticks: {
                        color: "white"  
                    },
                    grid: {
                        color: "rgba(255,255,255,0.2)"
                    }
                }
            }
        }
    });
}

/* EXTRA INFO (SUN + AIR QUALITY + ALERT PAGE) */
function renderExtraInfo() {
    extraInfoDiv.innerHTML = `
🌅 Sunrise: ${sunriseTime}<br>
🌇 Sunset: ${sunsetTime}<br>
🌫 Air Quality: ${airQualityLevel}
`;
    const alertBox = document.getElementById("alertBox");
    if (alertBox) {
        if (
            airQualityLevel === "Poor" ||
            airQualityLevel === "Very Poor"
        ) {
            alertBox.innerHTML = "⚠ Air quality is bad";
        }
        else {
            alertBox.innerHTML = "No alerts right now";
        }
    }
}

/* RENDER WEATHER */
function renderWeather() {
    if (!weatherData) return;
    currentWeatherDiv.innerHTML = "";
    weatherCardsDiv.innerHTML = "";
    hourlyCardsDiv.innerHTML = "";
    const uniqueDays = [];
    const fiveDays = weatherData.list.filter(forecast => {
        const date = new Date(forecast.dt_txt).getDate();
        if (!uniqueDays.includes(date)) {
            return uniqueDays.push(date);
        }
    });

    fiveDays.forEach((weatherItem, index) => {
        if (index === 0) {
            currentTemp = convertTemp(weatherItem.main.temp);
            currentWind = weatherItem.wind.speed;
            currentCondition = weatherItem.weather[0].main;
            currentWeatherDiv.innerHTML = `
<div>
<h2>${cityNameGlobal}</h2>
<h4>🌡 Temp: ${convertTemp(weatherItem.main.temp)}</h4>
<h4>💨 Wind: ${weatherItem.wind.speed} m/s</h4>
<h4>💧 Humidity: ${weatherItem.main.humidity}%</h4>
</div>

<div>
<img src="https://openweathermap.org/img/wn/${weatherItem.weather[0].icon}@4x.png">
<p>${weatherItem.weather[0].description}</p>
</div>
`;
        }
        else {
            const card = `
<li class="card">
<h3>${weatherItem.dt_txt.split(" ")[0]}</h3>
<img src="https://openweathermap.org/img/wn/${weatherItem.weather[0].icon}.png">
<h4>${convertTemp(weatherItem.main.temp)}</h4>
<p>${weatherItem.main.humidity}%</p>
</li>
`;
            weatherCardsDiv.insertAdjacentHTML(
                "beforeend",
                card
            );
        }
    });

    /* hourly */
    weatherData.list.slice(0, 8).forEach(hour => {
        const card = `
<li>
<p>${hour.dt_txt.split(" ")[1].slice(0, 5)}</p>
<img src="https://openweathermap.org/img/wn/${hour.weather[0].icon}.png">
<p>${convertTemp(hour.main.temp)}</p>
</li>
`;
        hourlyCardsDiv.insertAdjacentHTML(
            "beforeend",
            card
        );
    });
    renderChart();
}

/* AIR QUALITY */
function getAirQuality(lat, lon) {
    fetch(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
        .then(res => res.json())
        .then(data => {
            const levels = [
                "Good",
                "Fair",
                "Moderate",
                "Poor",
                "Very Poor"
            ];
            airQualityLevel =
                levels[data.list[0].main.aqi - 1];
            renderExtraInfo();
        });
}

/* SUN */
function getSunTimes(lat, lon) {
    fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
        .then(res => res.json())
        .then(data => {
            sunriseTime =
                new Date(data.sys.sunrise * 1000)
                    .toLocaleTimeString();
            sunsetTime =
                new Date(data.sys.sunset * 1000)
                    .toLocaleTimeString();
            renderExtraInfo();
        });
}

/* GET WEATHER */
function getWeatherDetails(city, lat, lon) {
    fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
        .then(res => res.json())
        .then(data => {
            weatherData = data;
            cityNameGlobal = city;

            checkWeatherAlert();
            renderWeather();
            loadWeatherMap(lat, lon);
        });
    getAirQuality(lat, lon);
    getSunTimes(lat, lon);
}

function checkWeatherAlert() {
    const alertBox = document.getElementById("alertBox");
    if (!weatherData || !alertBox) return;
    const current = weatherData.list[0];
    const tempC = current.main.temp - 273.15;
    const wind = current.wind.speed;
    const weatherMain = current.weather[0].main;
    let alertText = "";
    let tips = "";
    if (tempC > 40) {
        alertText = "🔥 Heatwave warning";
        tips = `
        <br><br>
        ✅ Drink more water<br>
        ✅ Avoid sun 12pm–4pm<br>
        ✅ Wear light clothes<br>
        ✅ Stay indoors
        `;
    }
    else if (wind > 10) {
        alertText = "🌪 Strong wind alert";
        tips = `
        <br><br>
        ✅ Stay inside home<br>
        ✅ Avoid trees / poles<br>
        ✅ Drive slowly<br>
        ✅ Close windows
        `;
    }
    else if (weatherMain === "Rain") {
        alertText = "🌧 Rain alert";
        tips = `
        <br><br>
        ✅ Carry umbrella<br>
        ✅ Avoid water areas<br>
        ✅ Drive carefully<br>
        ✅ Wear waterproof shoes
        `;
    }
    else if (weatherMain === "Thunderstorm") {
        alertText = "⛈ Thunderstorm warning";
        tips = `
        <br><br>
        ✅ Stay indoors<br>
        ✅ Avoid electric poles<br>
        ✅ Do not use phone outside<br>
        ✅ Stay away from trees
        `;
    }
    else if (
        airQualityLevel === "Poor" ||
        airQualityLevel === "Very Poor"
    ) {
        alertText = "⚠ Bad air quality";
        tips = `
        <br><br>
        ✅ Wear mask<br>
        ✅ Avoid outdoor exercise<br>
        ✅ Use air purifier<br>
        ✅ Keep windows closed
        `;
    }
    else {
        alertText = "✅ No alerts";
        tips = "<br><br>Weather is safe today 👍";
    }
    alertBox.innerHTML =
        `<h3>${alertText}</h3>
         <div class="tips">${tips}</div>`;
}

/* HISTORY */
function saveSearchHistory(city) {
    let history =
        JSON.parse(
            localStorage.getItem("weatherHistory")
        ) || [];
    history =
        history.filter(c => c !== city);
    history.unshift(city);
    if (history.length > 5) {
        history.pop();
    }
    localStorage.setItem(
        "weatherHistory",
        JSON.stringify(history)
    );
    renderSearchHistory();
}

function renderSearchHistory() {
    let history =
        JSON.parse(
            localStorage.getItem("weatherHistory")
        ) || [];
    searchHistoryList.innerHTML = "";
    history.forEach(city => {
        const li =
            document.createElement("li");
        li.textContent = city;
        li.addEventListener("click", () => {
            cityInput.value = city;
            getCityCoordinates();
        });
        searchHistoryList.appendChild(li);
    });
}

/* CITY */
function getCityCoordinates() {
    const cityName =
        cityInput.value.trim();
    if (cityName === "") return;
    fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${cityName}&limit=1&appid=${API_KEY}`)
        .then(res => res.json())
        .then(data => {
            const { lat, lon, name } = data[0];
            saveSearchHistory(name);
            getWeatherDetails(
                name,
                lat,
                lon
            );
            cityInput.value = "";
        });
}

/* LOCATION */
function getUserLocation() {
    navigator.geolocation
        .getCurrentPosition(position => {
            const {
                latitude,
                longitude
            } = position.coords;
            fetch(`https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${API_KEY}`)
                .then(res => res.json())
                .then(data => {
                    const cityName =
                        data[0].name;
                    saveSearchHistory(cityName);
                    getWeatherDetails(
                        cityName,
                        latitude,
                        longitude,
                    );
                });
        });
}

/* EVENTS */
searchBtn.addEventListener(
    "click",
    getCityCoordinates
);
locationBtn.addEventListener(
    "click",
    getUserLocation
);
cityInput.addEventListener(
    "keyup",
    e => {
        if (e.key === "Enter")
            getCityCoordinates();
    }
);

/* TEMP TOGGLE */
celsiusBtn.addEventListener(
    "click",
    () => {
        tempUnit = "C";
        celsiusBtn.classList.add("active");
        fahrenheitBtn.classList.remove("active");
        renderWeather();
    }
);

fahrenheitBtn.addEventListener(
    "click",
    () => {
        tempUnit = "F";
        fahrenheitBtn.classList.add("active");
        celsiusBtn.classList.remove("active");
        renderWeather();
    }
);

renderSearchHistory();

/* AUTO LOAD */
window.addEventListener(
    "load",
    () => {
        getUserLocation();
    }
);

let map;

function loadWeatherMap(lat, lon) {
    if (!window.L) return;
    if (map) {map.remove();}
    
    map = L.map('weatherMap').setView([lat, lon], 7);

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        { attribution: "Map" }
    ).addTo(map);

    L.tileLayer(
        `https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=${API_KEY}`,
        { opacity: 0.5 }
    ).addTo(map);
    L.marker([lat, lon]).addTo(map);
    updateMapInfo(lat, lon);
}

function updateMapInfo(lat, lon) {
    if (!mapInfoDiv) return;
    let alertStatus = "Safe";
    if (currentCondition === "Rain")
        alertStatus = "Rain Alert";

    if (currentCondition === "Thunderstorm")
        alertStatus = "Storm Alert";

    if (currentWind > 10)
        alertStatus = "Strong Wind";

    mapInfoDiv.innerHTML = `
<span>📍 Location: ${cityNameGlobal}</span>
<span>🌍 Latitude: ${lat.toFixed(2)}</span>
<span>🌍 Longitude: ${lon.toFixed(2)}</span>

<span>🌡 Temperature: ${currentTemp}</span>
<span>💨 Wind: ${currentWind} m/s</span>
<span>☁ Condition: ${currentCondition}</span>

<span>
   <font color="gold">⚠</font> Status: ${alertStatus}
</span>
`;
}