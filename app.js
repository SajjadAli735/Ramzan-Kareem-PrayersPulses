let cityName = document.getElementById("cityName");
let countryName = document.getElementById("countryName");
let rozaTime = document.getElementById("rozaTime");

let timer;
let intervalId;

// Create the main card once
const mainCard = document.createElement("div");
mainCard.className = "main-card";
mainCard.innerHTML = `
  <h2 id="card-title">🕌 Timings</h2>
  <div id="prayer-rows"></div>
`;
rozaTime.appendChild(mainCard);

const prayerRows = document.getElementById("prayer-rows");
const cardTitle = document.getElementById("card-title");

cityName.addEventListener("input", startTimer);
countryName.addEventListener("input", startTimer);

function startTimer() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (cityName.value && countryName.value) {
      getTodayTime();
    }
  }, 1000);
}

function convertToAMPM(time) {
  let [h, m] = time.split(":").map(Number);
  let ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function getCurrentPrayer(t) {
  let now = new Date();
  let nowMin = now.getHours() * 60 + now.getMinutes();

  let prayers = [
    { name: "Fajr", time: t.Fajr },
    { name: "Dhuhr", time: t.Dhuhr },
    { name: "Asr", time: t.Asr },
    { name: "Maghrib", time: t.Maghrib },
    { name: "Isha", time: t.Isha },
  ];

  for (let i = 0; i < prayers.length; i++) {
    let [h, m] = prayers[i].time.split(":").map(Number);
    let start = h * 60 + m;
    let end =
      i < prayers.length - 1
        ? prayers[i + 1].time.split(":").map(Number)[0] * 60 +
          prayers[i + 1].time.split(":").map(Number)[1]
        : 1440;

    if (nowMin >= start && nowMin < end) {
      return { current: prayers[i].name, start, end };
    }
  }

  // Default to Isha if no match
  return { current: "Isha", start: 0, end: 1440 };
}

async function getTodayTime() {
  if (intervalId) clearInterval(intervalId);

  let date = new Date();
  let newdate = `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;

  try {
    let res = await fetch(
      `https://api.aladhan.com/v1/timingsByCity/${newdate}?city=${cityName.value}&country=${countryName.value}&method=1`,
    );
    let data = await res.json();
    let t = data.data.timings;

    // Update every second
    intervalId = setInterval(() => {
      let c = getCurrentPrayer(t);

      // Remaining time
      let now = new Date();
      let nowMin = now.getHours() * 60 + now.getMinutes();
      let remaining = c.end - nowMin > 0 ? c.end - nowMin : 0;
      let rh = Math.floor(remaining / 60);
      let rm = remaining % 60;

      let items = [
        { name: "SEHRI", time: t.Imsak },
        { name: "FAJR", time: t.Fajr },
        { name: "SUNRISE", time: t.Sunrise },
        { name: "DHUHR", time: t.Dhuhr },
        { name: "ASR", time: t.Asr },
        { name: "SUNSET", time: t.Sunset },
        { name: "IFTAR", time: t.Sunset },
        { name: "MAGHRIB", time: t.Maghrib },
        { name: "ISHA", time: t.Isha },
      ];

      // Update card title
      cardTitle.innerText = `🕌 ${cityName.value} Timings`;

      // Update rows only
      let rowsHtml = "";
      items.forEach((item) => {
        let isActive = item.name.toLowerCase().includes(c.current.toLowerCase())
          ? "active"
          : "";

        rowsHtml += `
          <div class="row ${isActive}">
            <div>
              ${item.name}
              ${isActive ? `<div class="info">⏳ ${rh}h ${rm}m left</div>` : ""}
            </div>
            <div class="time">${convertToAMPM(item.time)}</div>
          </div>
        `;
      });

      prayerRows.innerHTML = rowsHtml;
    }, 1000);
  } catch (error) {
    console.error("Error fetching prayer times:", error);
    prayerRows.innerHTML =
      "<p>Unable to fetch prayer times. Check city/country name.</p>";
  }
}
