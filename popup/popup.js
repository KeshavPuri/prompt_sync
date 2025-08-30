// popup.js (The Ultimate Final Version for All Sites)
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
    this.render(document.querySelector('.nav-tab.active')?.dataset.tab || 'home');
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
    document.getElementById("total-summaries").textContent = this.summaries.length;
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.url) {
        document.getElementById("site-name").textContent = this.getDomainFromUrl(tab.url);
      }
    } catch (e) { /* ignore */ }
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
            <button class="summary-btn" data-action="rename">Rename</button>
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
      this.loadData();
    } else if (action === 'rename') {
      const newTitle = prompt("Enter new name:", summary.title);
      if (newTitle && newTitle.trim()) {
        chrome.runtime.sendMessage({
          action: "renameContext", data: { summaryId: summary.id, newTitle: newTitle.trim() }
        }, () => this.loadData());
      }
    } else if (action === 'load') {
      this.showStatus("Transforming prompts...", "info");
      chrome.runtime.sendMessage({
        action: "transformAndLoad", data: { textToTransform: summary.fullText }
      }, (response) => {
        if (response && response.success) this.injectPrompts(response.transformedText);
        else this.showStatus(response?.error || "Transform Error", "error");
      });
    }
  }
  
  async injectPrompts(text) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab) throw new Error("No active tab.");
      const domain = this.getDomainFromUrl(tab.url);
      
      this.showStatus("Injecting prompt...", "info");
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: (textToInject, currentDomain) => {
            let inputField;
            // --- MASTER INJECTION SELECTORS ---
            const selectors = {
                ChatGPT: 'textarea[id="prompt-textarea"]',
                Gemini: 'div.ql-editor[contenteditable="true"]',
                Claude: 'div.ProseMirror',
                Perplexity: 'textarea[placeholder*="Ask"]',
            };
            const selector = selectors[currentDomain];
            if (selector) inputField = document.querySelector(selector);
            
            if (inputField) {
              if (inputField.isContentEditable || inputField.contentEditable === 'true') {
                  inputField.innerText = textToInject;
              } else {
                  inputField.value = textToInject;
              }
              inputField.dispatchEvent(new Event('input', { bubbles: true }));
              inputField.focus();
              return true;
            }
            return false;
        },
        args: [text, domain]
      });
      if (!results.some(r => r.result)) throw new Error("Could not find input box on this page.");
    } catch (e) { this.showStatus(e.message, "error"); }
  }

  async handleSaveContext() {
    this.showStatus("Extracting prompts...", "info");
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const domain = this.getDomainFromUrl(tab.url);
      if (domain === 'Other') throw new Error("This website is not supported.");

      const extractFunction = (currentDomain) => {
        const userPrompts = [];
        // --- MASTER EXTRACTION SELECTORS ---
        const selectors = {
            ChatGPT: 'div[data-message-author-role="user"] div.whitespace-pre-wrap',
            Gemini: 'div.query-text',
            Claude: 'div[data-testid="human-message"]',
            Perplexity: 'div[class*="RequestWrapper"] div[class*="prose"]',
        };
        const selector = selectors[currentDomain];
        if (selector) {
            document.querySelectorAll(selector).forEach(el => userPrompts.push(el.innerText.trim()));
        }
        return userPrompts.join('\n\n');
      };

      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: extractFunction,
        args: [domain]
      });

      const extractedText = results.find(r => r.result)?.result;
      if (extractedText && extractedText.trim().length > 0) {
        const customTitle = prompt("Enter a name for this context:", "New Topic");
        if (!customTitle) return this.showStatus("Save cancelled.", "info");
        
        chrome.runtime.sendMessage({
          action: "saveContext",
          data: { conversationText: extractedText, customTitle: customTitle, url: tab.url, domain: domain }
        }, (response) => {
          if (response && response.success) this.loadData();
          else this.showStatus(response?.error || "Save Error", "error");
        });
      } else {
        throw new Error("No user prompts found on this page.");
      }
    } catch (error) { this.showStatus(error.message, "error"); }
  }

  getDomainFromUrl(url) {
    if (!url) return "Other";
    const hostname = new URL(url).hostname;
    if (hostname.includes("chatgpt.com")) return "ChatGPT";
    if (hostname.includes("gemini.google.com")) return "Gemini";
    if (hostname.includes("claude.ai")) return "Claude";
    if (hostname.includes("perplexity.ai")) return "Perplexity";
    return "Other";
  }

  showStatus(message, type, duration = 2000) {
    this.statusBar.textContent = message;
    this.statusBar.className = `status-bar ${type}`;
    if (type !== 'error') {
      setTimeout(() => { this.statusBar.textContent = ""; this.statusBar.className = "status-bar"; }, duration);
    }
  }
}