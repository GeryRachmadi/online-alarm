// DOM elements
const currentTimeEl = document.getElementById("current-time");
const alarmForm = document.getElementById("alarm-form");
const alarmTimeInput = document.getElementById("alarm-time");
const statusMessageEl = document.getElementById("status-message");
const activeAlarmEl = document.getElementById("active-alarm");
const alarmAlertEl = document.getElementById("alarm-alert");
const alarmAlertTextEl = document.getElementById("alarm-alert-text");
const stopAlarmBtn = document.getElementById("stop-alarm-btn");

// Application state
let alarmTime = null; // Stores the active alarm as "HH:MM", or null if none is set
let isRinging = false; // Tracks whether the alarm is currently ringing
let audioContext = null; // Web Audio API context for the alarm sound
let soundIntervalId = null; // Interval ID for repeating the alarm beep

/**
 * Pads a number with a leading zero so it always has 2 digits (e.g., 5 -> "05").
 */
function formatTwoDigits(value) {
  return String(value).padStart(2, "0");
}

/**
 * Converts an "HH:MM" string into total minutes since midnight.
 */
function timeStringToMinutes(timeString) {
  const [hours, minutes] = timeString.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Displays a status message to the user ("error", "success", or "info").
 */
function showStatus(message, type) {
  statusMessageEl.textContent = message;
  statusMessageEl.className = "status-message";

  if (type) {
    statusMessageEl.classList.add(type);
  }
}

/**
 * Updates the active alarm indicator below the form.
 */
function updateActiveAlarmDisplay() {
  if (alarmTime) {
    activeAlarmEl.textContent = `Active alarm: ${alarmTime}`;
    activeAlarmEl.hidden = false;
  } else {
    activeAlarmEl.textContent = "";
    activeAlarmEl.hidden = true;
  }
}

/**
 * Plays a single short beep using the Web Audio API.
 * Fails silently if the browser does not support Web Audio or blocks autoplay.
 */
function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return;
    }

    if (!audioContext) {
      audioContext = new AudioCtx();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);

    gainNode.gain.setValueAtTime(0.25, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.4);
  } catch (error) {
    // Visual notification remains active even if audio cannot play
  }
}

/**
 * Starts repeating the alarm beep every second.
 */
function startAlarmSound() {
  stopAlarmSound();
  playBeep();
  soundIntervalId = setInterval(playBeep, 1000);
}

/**
 * Stops the repeating alarm sound.
 */
function stopAlarmSound() {
  if (soundIntervalId !== null) {
    clearInterval(soundIntervalId);
    soundIntervalId = null;
  }
}

/**
 * Triggers the alarm notification and sound.
 */
function triggerAlarm(triggeredTime) {
  // Clear alarmTime immediately so the alarm does not trigger repeatedly
  alarmTime = null;
  isRinging = true;

  updateActiveAlarmDisplay();
  showStatus("", "");

  alarmAlertTextEl.textContent = `Alarm ringing! (${triggeredTime})`;
  alarmAlertEl.hidden = false;
  startAlarmSound();
}

/**
 * Stops the ringing alarm and resets the ringing state.
 */
function stopAlarm() {
  if (!isRinging) {
    return;
  }

  isRinging = false;
  stopAlarmSound();
  alarmAlertEl.hidden = true;
  showStatus("Alarm stopped.", "info");
}

/**
 * Checks whether the current time matches the active alarm time.
 */
function checkAlarm(currentHHMM) {
  if (alarmTime !== null && !isRinging && currentHHMM === alarmTime) {
    triggerAlarm(currentHHMM);
  }
}

/**
 * Updates the 24-hour clock display and checks the alarm every tick.
 */
function updateClock() {
  const now = new Date();
  const hours = formatTwoDigits(now.getHours());
  const minutes = formatTwoDigits(now.getMinutes());
  const seconds = formatTwoDigits(now.getSeconds());

  const currentHHMM = `${hours}:${minutes}`;
  currentTimeEl.textContent = `${currentHHMM}:${seconds}`;

  checkAlarm(currentHHMM);
}

/**
 * Validates and sets a new alarm when the form is submitted.
 */
function handleSetAlarm(event) {
  event.preventDefault();

  const selectedTime = alarmTimeInput.value;

  if (!selectedTime) {
    showStatus("Please select a valid alarm time.", "error");
    return;
  }

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const selectedMinutes = timeStringToMinutes(selectedTime);

  if (selectedMinutes <= currentMinutes) {
    showStatus("Please choose a time later than the current local time.", "error");
    return;
  }

  // Stop any currently ringing alarm if the user sets a new one
  if (isRinging) {
    isRinging = false;
    stopAlarmSound();
    alarmAlertEl.hidden = true;
  }

  // Only one active alarm is allowed at a time
  alarmTime = selectedTime;
  updateActiveAlarmDisplay();
  showStatus(`Alarm set for ${alarmTime}.`, "success");
}

// Event listeners
alarmForm.addEventListener("submit", handleSetAlarm);
stopAlarmBtn.addEventListener("click", stopAlarm);

// Initialize the clock immediately and update every second
updateClock();
setInterval(updateClock, 1000);
