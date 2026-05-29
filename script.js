const root = document.documentElement;
const hero = document.querySelector(".hero");
const heroVideo = document.querySelector(".hero-logo-video");
const timeSelect = document.querySelector("#time");
const dateInput = document.querySelector("#date");
const bookingForm = document.querySelector("#booking-form");
const serviceSelect = document.querySelector("#service");

let latestProgress = 0;
let currentVideoTime = 0;
const ease = 0.15;

if (window.location.protocol === "file:") {
  console.warn(
    "AVISO: O site está sendo executado via protocolo local 'file://'. Em vários navegadores (como Chrome/Edge), o controle de tempo do vídeo (scrubbing) ao rolar falha ou trava quando aberto localmente diretamente do arquivo. Para funcionar perfeitamente, use um servidor HTTP local (ex: http://localhost:8000)."
  );
}

if (heroVideo) {
  heroVideo.pause();

  // Immediately pause when autoplay triggers — we control currentTime via scroll
  const pauseOnAutoplay = () => {
    heroVideo.pause();
    heroVideo.removeEventListener("play", pauseOnAutoplay);
  };
  heroVideo.addEventListener("play", pauseOnAutoplay);

  const initVideoOnMetadata = () => {
    heroVideo.pause();
    updateLogoProgress();
    currentVideoTime = latestProgress * heroVideo.duration;
    heroVideo.currentTime = currentVideoTime;
    console.log("Vídeo carregado com sucesso. Duração:", heroVideo.duration);
  };

  if (heroVideo.readyState >= 1) {
    initVideoOnMetadata();
  } else {
    heroVideo.addEventListener("loadedmetadata", initVideoOnMetadata);
  }

  heroVideo.addEventListener("error", (e) => {
    console.error("Erro ao carregar o vídeo. Verifique se o arquivo existe e o formato é compatível:", heroVideo.error);
  });

  // Mobile decoder warm-up: a brief play→pause within the first user gesture
  // unlocks the video decoder so that setting currentTime works smoothly.
  let decoderWarmedUp = false;
  function warmUpDecoder() {
    if (decoderWarmedUp) return;
    decoderWarmedUp = true;

    const playPromise = heroVideo.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          heroVideo.pause();
          heroVideo.currentTime = latestProgress * (heroVideo.duration || 0);
        })
        .catch(() => {
          /* autoplay blocked — no action needed */
        });
    } else {
      heroVideo.pause();
    }

    window.removeEventListener("touchstart", warmUpDecoder);
    window.removeEventListener("scroll", warmUpDecoder);
  }

  window.addEventListener("touchstart", warmUpDecoder, { once: true, passive: true });
  window.addEventListener("scroll", warmUpDecoder, { once: true, passive: true });
}

const slots = [
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
];

function updateLogoProgress() {
  if (!hero) return;

  const heroRect = hero.getBoundingClientRect();
  const scrollable = hero.offsetHeight - window.innerHeight;
  latestProgress = Math.min(Math.max(Math.abs(heroRect.top) / scrollable, 0), 1);

  root.style.setProperty("--logo-progress", latestProgress.toFixed(3));
}

function updateVideoFrame() {
  if (!heroVideo || isNaN(heroVideo.duration) || heroVideo.duration === 0) return;

  const targetTime = latestProgress * heroVideo.duration;

  // Snap instantly to boundaries if very close, ensuring video finishes completely
  if (latestProgress >= 0.97) {
    currentVideoTime = heroVideo.duration;
  } else if (latestProgress <= 0.03) {
    currentVideoTime = 0;
  } else {
    currentVideoTime += (targetTime - currentVideoTime) * 0.15;
  }

  if (currentVideoTime < 0) currentVideoTime = 0;
  if (currentVideoTime > heroVideo.duration) currentVideoTime = heroVideo.duration;

  if (Math.abs(heroVideo.currentTime - currentVideoTime) > 0.01) {
    heroVideo.currentTime = currentVideoTime;
  }
}

function trackLogoProgress() {
  updateLogoProgress();
  updateVideoFrame();
  requestAnimationFrame(trackLogoProgress);
}

function setMinimumDate() {
  if (!dateInput) return;

  const today = new Date();
  const isoDate = today.toISOString().split("T")[0];
  dateInput.min = isoDate;
  dateInput.value = isoDate;
}

function renderSlots() {
  if (!timeSelect) return;

  timeSelect.innerHTML = slots
    .map((slot) => `<option value="${slot}">${slot}</option>`)
    .join("");
}

function buildWhatsAppMessage(formData) {
  const notes = formData.get("notes")?.trim();
  const message = [
    "Oi, Barbio! Quero confirmar um horário.",
    "",
    `Nome: ${formData.get("name")}`,
    `Serviço: ${formData.get("service")}`,
    `Barbeiro: ${formData.get("barber")}`,
    `Data: ${formData.get("date")}`,
    `Horário: ${formData.get("time")}`,
    notes ? `Observação: ${notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return encodeURIComponent(message);
}

function handleBooking(event) {
  event.preventDefault();

  const formData = new FormData(bookingForm);
  const message = buildWhatsAppMessage(formData);
  const phone = "5521979576258";

  window.open(`https://wa.me/${phone}?text=${message}`, "_blank", "noopener,noreferrer");
}

function selectServiceForBooking(serviceName) {
  if (!serviceSelect) return;

  serviceSelect.value = serviceName;
  document.querySelector("#agenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  window.setTimeout(() => serviceSelect.focus(), 520);
}

window.addEventListener("scroll", updateLogoProgress, { passive: true });
window.addEventListener("resize", updateLogoProgress);
document.querySelectorAll(".service-booking-button").forEach((button) => {
  button.addEventListener("click", () => selectServiceForBooking(button.dataset.service));
});

renderSlots();
setMinimumDate();
trackLogoProgress();

if (bookingForm) {
  bookingForm.addEventListener("submit", handleBooking);
}
