import { startVessel } from "./vessel.js";

const photo = document.getElementById("portrait-photo");
const monogram = document.getElementById("monogram-card");

if (photo && monogram) {
  const showMonogram = () => {
    photo.hidden = true;
    monogram.hidden = false;
  };

  photo.addEventListener("error", showMonogram);

  if (photo.complete && photo.naturalWidth === 0) {
    showMonogram();
  }
}

const vesselCanvas = document.getElementById("vessel-canvas");
const vesselFallback = document.getElementById("vessel-fallback");
if (vesselCanvas && vesselFallback) {
  try {
    startVessel(vesselCanvas, vesselFallback);
  } catch {
    vesselCanvas.hidden = true;
    vesselFallback.hidden = false;
  }
}
