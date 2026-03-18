const statusEl = document.getElementById("status");
const buttons = Array.from(document.querySelectorAll("button[data-action]"));

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.classList.remove("status--error", "status--success");

  if (type) {
    statusEl.classList.add(type);
  }
}

function setLoading(loading) {
  buttons.forEach((button) => {
    button.disabled = loading;
  });
}

async function getActiveTab() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

async function dispatchAction(action) {
  const tab = await getActiveTab();

  if (!tab || !tab.id) {
    throw new Error("Unable to access current tab.");
  }

  if (!tab.url || !/^https:\/\/gemini\.google\.com\//.test(tab.url)) {
    throw new Error("Open a Gemini tab first.");
  }

  const response = await browser.tabs.sendMessage(tab.id, { action });
  if (!response || response.ok !== true) {
    throw new Error(response?.message || "Action failed.");
  }

  return response.message;
}

async function handleAction(action) {
  try {
    setLoading(true);
    setStatus("Working...");

    const message = await dispatchAction(action);
    setStatus(message || "Done.", "status--success");
  } catch (error) {
    setStatus(error.message || "Something went wrong.", "status--error");
  } finally {
    setLoading(false);
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    handleAction(button.dataset.action);
  });
});
