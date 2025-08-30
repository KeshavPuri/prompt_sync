// background.js (Final Version with API Fix)
// require('dotenv').config();
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ summaries: [] });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "saveContext") {
    handleSaveContext(request.data, sendResponse);
  } else if (request.action === "transformAndLoad") {
    handleTransformAndLoad(request.data, sendResponse);
  } else if (request.action === "renameContext") {
    handleRenameContext(request.data, sendResponse);
  }
  return true; // Keep message channel open for async response
});

async function handleSaveContext(data, sendResponse) {
  try {
    const { conversationText, customTitle, domain } = data;
    const summaryObj = {
      id: `summary_${Date.now()}`,
      title: customTitle,
      fullText: conversationText,
      domain: domain,
      timestamp: new Date().toISOString(),
    };
    const { summaries } = await chrome.storage.local.get("summaries");
    summaries.push(summaryObj);
    await chrome.storage.local.set({ summaries: summaries });
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

async function handleTransformAndLoad(data, sendResponse) {
  try {
    // Fetch API key from chrome.storage.local
    const { API_KEY } = await chrome.storage.local.get("API_KEY");
    if (!API_KEY) {
      throw new Error(
        "API key not set. Please set API_KEY in chrome.storage.local."
      );
    }
    const transformedText = await transformTextForInjection(
      data.textToTransform,
      API_KEY
    );
    sendResponse({ success: true, transformedText: transformedText });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

async function handleRenameContext(data, sendResponse) {
  try {
    const { summaryId, newTitle } = data;
    const { summaries } = await chrome.storage.local.get("summaries");
    const summaryIndex = summaries.findIndex((s) => s.id === summaryId);
    if (summaryIndex > -1) summaries[summaryIndex].title = newTitle;
    await chrome.storage.local.set({ summaries: summaries });
    sendResponse({ success: true });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

async function transformTextForInjection(text, apiKey) {
  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "mistralai/mistral-7b-instruct:free",
        messages: [
          {
            role: "system",
            content:
              "You are an expert prompt engineer. Combine the user's raw prompts into a single, natural-sounding instruction for a new AI assistant.",
          },
          {
            role: "user",
            content: text,
          },
        ],
        max_tokens: 200,
      }),
    }
  );
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      `API Error: ${errorData.error?.message || response.statusText}`
    );
  }
  const data = await response.json();
  return data.choices[0].message.content.trim();
}

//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
