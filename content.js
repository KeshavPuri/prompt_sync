// popup.js (Phase 3 Version)
document.addEventListener("DOMContentLoaded", () => {
  const manager = new PopupManager();
  manager.init();
});

class PopupManager {
  constructor() {
    this.saveContextBtn = document.getElementById("save-context-popup");
    this.summariesList = document.getElementById("summaries-list");
    this.statusBar = document.getElementById("status-bar");
    this.summaries = [];
  }

  async init() {
    await this.loadData();
    this.setupEventListeners();
    this.switchTab('home');
  }

  async loadData() {
    const result = await chrome.storage.local.get("summaries");
    this.summaries = result.summaries || [];
    this.render('home');
  }

  setupEventListeners() {
    document.querySelectorAll(".nav-tab").forEach(tab => {
      tab.addEventListener("click", (e) => this.switchTab(e.currentTarget.dataset.tab));
    });
    if (this.saveContextBtn) this.saveContextBtn.addEventListener("click", () => this.handleSaveContext());
  }

  switchTab(tabName) {
    document.querySelectorAll(".nav-tab").forEach(tab => tab.classList.toggle("active", tab.dataset.tab === tabName));
    document.querySelectorAll(".tab-pane").forEach(pane => pane.classList.toggle("active", pane.id === `${tabName}-tab`));
    this.render(tabName);
  }

  render(tabName) {
    if (tabName === 'home') this.renderHome();
    else if (tabName === 'saved') this.renderSummaries();
  }

  async renderHome() {
    // This function can be expanded later
  }

  renderSummaries() {
    if (!this.summariesList) return;
    if (this.summaries.length === 0) {
      this.summariesList.innerHTML = '<div class="no-contexts">No contexts saved yet.</div>';
      return;
    }
    const sorted = [...this.summaries].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    this.summariesList.innerHTML = sorted.map(s => `
      <div class="summary-item" data-id="${s.id}">
        <div class="summary-title">${s.title}</div>
        <div class="summary-footer">
          <div class="summary-date">${new Date(s.timestamp).toLocaleDateString()}</div>
          <div class="summary-actions">
            <button class="summary-btn" data-action="load">Smart Load</button>
            <button class="summary-btn danger" data-action="delete">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
    this.summariesList.querySelectorAll('.summary-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.handleSummaryAction(e));
    });
  }

  async handleSummaryAction(e) {
    const action = e.currentTarget.dataset.action;
    const summaryItem = e.currentTarget.closest('.summary-item');
    const summaryId = summaryItem.dataset.id;
    const summary = this.summaries.find(s => s.id === summaryId);
    if (!summary) return;

    if (action === 'delete') {
      this.summaries = this.summaries.filter(s => s.id !== summaryId);
      await chrome.storage.local.set({ summaries: this.summaries });
      this.renderSummaries();
      this.showStatus("Context deleted!", "success");
    } else if (action === 'load') {
      // Ab hum seedhe inject nahi karenge, pehle transform karenge
      this.showStatus("Transforming prompts...", "info");
      chrome.runtime.sendMessage({
        action: "transformAndLoad",
        data: { textToTransform: summary.fullText }
      }, (response) => {
        if (response && response.success) {
          this.injectPrompts(response.transformedText);
        } else {
          this.showStatus(response?.error || "Transform Error", "error");
        }
      });
    }
  }
  
  async injectPrompts(text) {
      // Yeh function pichle version jaisa hi hai
      // ...

      try {

     const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

if (!tab) throw new Error("No active tab.");

 const domain = this.getDomainFromUrl(tab.url);



this.showStatus("Injecting prompts...", "info");

await chrome.scripting.executeScript({
 target: { tabId: tab.id, allFrames: true },

func: (textToInject, currentDomain) => {

let inputField;

if (currentDomain === 'ChatGPT') inputField = document.querySelector('textarea[id="prompt-textarea"]');
 else if (currentDomain === 'Gemini') inputField = document.querySelector('div.ql-editor');

 if (inputField) {

 if (inputField.isContentEditable || inputField.contentEditable === 'true') inputField.innerText = textToInject;

 else inputField.value = textToInject;

inputField.focus();

 }
 },

args: [text, domain]

 });

 this.showStatus("Prompts injected!", "success");
 } catch (e) {
 this.showStatus("Could not inject prompts.", "error");

}
  }
  
  async handleSaveContext() {
    this.showStatus("Extracting prompts...", "info");
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id) throw new Error("Not a valid page.");
      const domain = this.getDomainFromUrl(tab.url);
      if (domain === 'Other') throw new Error("This website is not supported.");

      const extractFunction = () => { /* ... pichla extraction function ... */ };

      const results = await chrome.scripting.executeScript({ /* ... */ });
      const extractedText = results.find(r => r.result)?.result;

      if (extractedText && extractedText.trim().length > 0) {
        // --- FEATURE 1: Custom Naming ---
        const customTitle = prompt("Enter a name for this context:", "New Chat Topic");
        if (!customTitle) {
            this.showStatus("Save cancelled.", "info");
            return; // User cancelled the prompt
        }
        
        this.showStatus("Saving...", "info");
        chrome.runtime.sendMessage({
          action: "saveContext",
          data: { 
              conversationText: extractedText, 
              customTitle: customTitle, // Hum custom title bhej rahe hain
              url: tab.url, 
              domain: domain 
          }
        }, (response) => {
          if (response && response.success) {
            this.showStatus("Context Saved!", "success");
            this.loadData();
          } else {
            this.showStatus(response?.error || "Save Error", "error");
          }
        });
      } else {
        throw new Error("No user prompts found on this page.");
      }
    } catch (error) {
      this.showStatus(error.message, "error");
    }
  }

  // Baaki functions (getDomainFromUrl, showStatus, etc.)
  getDomainFromUrl(url) { /* ... */ }
  showStatus(message, type, duration = 2000) { /* ... */ }
}