// options.js
// Handles saving and loading the API key for the extension

document.addEventListener("DOMContentLoaded", () => {
  const apiKeyInput = document.getElementById("apiKey");
  const saveBtn = document.getElementById("saveBtn");
  const status = document.getElementById("status");

  // Load existing API key
  chrome.storage.local.get("API_KEY", (result) => {
    if (result.API_KEY) {
      apiKeyInput.value = result.API_KEY;
    }
  });

  saveBtn.addEventListener("click", () => {
    const apiKey = apiKeyInput.value.trim();
    chrome.storage.local.set({ API_KEY: apiKey }, () => {
      status.textContent = "API key saved!";
      setTimeout(() => {
        status.textContent = "";
      }, 2000);
    });
  });
});
