const $ = (id) => document.getElementById(id);
const choices = [...document.querySelectorAll("[data-platform]")];
const permissionInputs = [...document.querySelectorAll("[data-permission]")];
const note = $("permissionNote");
const status = $("platformStatus");
const KEY = "jomy_platform_preferences_v1";
const defaults = { platform: detectPlatform(), permissions: { microphone: false, notifications: false, location: false } };
let prefs;
try { prefs = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { prefs = defaults; }
prefs.permissions = { ...defaults.permissions, ...(prefs.permissions || {}) };
function detectPlatform() {
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "ios";
}
function save() { localStorage.setItem(KEY, JSON.stringify(prefs)); }
function render() {
  choices.forEach(button => {
    const selected = button.dataset.platform === prefs.platform;
    button.setAttribute("aria-pressed", String(selected));
    button.querySelector("i").textContent = selected ? "●" : "○";
  });
  permissionInputs.forEach(input => { input.checked = Boolean(prefs.permissions[input.dataset.permission]); });
  status.textContent = prefs.platform === "ios" ? "iOS selected" : "Android selected";
}
choices.forEach(button => button.addEventListener("click", () => {
  prefs.platform = button.dataset.platform; save(); render();
  note.textContent = prefs.platform === detectPlatform()
    ? "This device profile is selected. Enable only the permissions you want."
    : "Platform preference changed. This does not connect another phone; open this PWA on that device to grant its permissions.";
}));
async function requestPermission(kind) {
  if (kind === "microphone") {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone permission is not available in this browser.");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach(track => track.stop());
    return true;
  }
  if (kind === "notifications") {
    if (!("Notification" in window)) throw new Error("Notifications are not supported by this browser.");
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") throw new Error("Notifications are blocked in browser settings.");
    return (await Notification.requestPermission()) === "granted";
  }
  if (kind === "location") {
    if (!("geolocation" in navigator)) throw new Error("Location is not supported by this browser.");
    await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 12000, maximumAge: 60000 }));
    return true;
  }
  return false;
}
permissionInputs.forEach(input => input.addEventListener("change", async () => {
  const kind = input.dataset.permission;
  if (!input.checked) {
    prefs.permissions[kind] = false; save();
    note.textContent = kind[0].toUpperCase() + kind.slice(1) + " access is off for this app profile.";
    return;
  }
  input.disabled = true; note.textContent = "Waiting for your device permission…";
  try {
    const granted = await requestPermission(kind);
    prefs.permissions[kind] = Boolean(granted);
    if (!granted) input.checked = false;
    note.textContent = granted
      ? kind[0].toUpperCase() + kind.slice(1) + " permission granted by the device."
      : "Permission was not granted. The feature remains off.";
  } catch (error) {
    input.checked = false; prefs.permissions[kind] = false;
    note.textContent = error?.message || "Permission could not be enabled.";
  } finally {
    input.disabled = false; save(); render();
  }
}));
render();
