(() => {
  if (window.__geminiBulkDeleteInitialized) {
    return;
  }

  window.__geminiBulkDeleteInitialized = true;

  const SELECTORS = {
    conversationItem: ".conversation-items-container",
    conversationRoot: '[data-test-id="conversation"]',
    actionsMenuButton: 'button[data-test-id="actions-menu-button"]',
    checkbox: ".conversation-checkbox",
    overlay: "div.cdk-overlay-container",
    dialogContainer:
      'mat-dialog-container[role="dialog"], .mat-mdc-dialog-container[role="dialog"]',
    deleteButton: 'button[data-test-id="delete-button"]',
    confirmButton: 'button[data-test-id="confirm-button"]',
  };

  const WAIT = {
    short: 120,
    medium: 250,
    actionTimeout: 3000,
    confirmTimeout: 12000,
  };

  let stopRequested = false;

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function throwIfStopRequested() {
    if (stopRequested) {
      throw new Error("Deletion stopped.");
    }
  }

  function getConversationItems() {
    return Array.from(document.querySelectorAll(SELECTORS.conversationItem));
  }

  function createCheckbox(index) {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "conversation-checkbox";
    checkbox.setAttribute("aria-label", `Select conversation ${index + 1}`);
    checkbox.style.marginRight = "10px";
    checkbox.style.cursor = "pointer";

    checkbox.addEventListener("click", (event) => {
      event.stopPropagation();
    });

    checkbox.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });

    return checkbox;
  }

  function ensureCheckboxes() {
    const items = getConversationItems();
    let created = 0;

    items.forEach((item, index) => {
      const root = item.querySelector(SELECTORS.conversationRoot);
      if (!root) {
        return;
      }

      const existing = root.querySelector(SELECTORS.checkbox);
      if (existing) {
        return;
      }

      root.insertAdjacentElement("afterbegin", createCheckbox(index));
      created += 1;
    });

    return { total: items.length, created };
  }

  function removeCheckboxes() {
    const checkboxes = document.querySelectorAll(SELECTORS.checkbox);
    const removed = checkboxes.length;
    checkboxes.forEach((checkbox) => checkbox.remove());
    return { removed };
  }

  function toggleCheckboxesVisibility() {
    const existing = document.querySelectorAll(SELECTORS.checkbox).length;

    if (existing > 0) {
      const result = removeCheckboxes();
      return {
        mode: "removed",
        total: result.removed,
      };
    }

    const result = ensureCheckboxes();
    return {
      mode: "added",
      total: result.total,
      added: result.created,
    };
  }

  function getSelectedCheckboxes() {
    return Array.from(
      document.querySelectorAll(`${SELECTORS.checkbox}:checked`),
    );
  }

  function getAllCheckboxes() {
    return Array.from(document.querySelectorAll(SELECTORS.checkbox));
  }

  function setSelectionState(checked) {
    const checkboxes = getAllCheckboxes();
    checkboxes.forEach((checkbox) => {
      checkbox.checked = checked;
    });

    return {
      total: checkboxes.length,
      selected: checked ? checkboxes.length : 0,
    };
  }

  function findActionButton(checkbox) {
    const row = checkbox.closest(SELECTORS.conversationItem);
    if (!row) {
      return null;
    }

    const actionsButton = row.querySelector(SELECTORS.actionsMenuButton);
    if (actionsButton) {
      return actionsButton;
    }

    const fallbackButton = row.querySelector("button");
    return fallbackButton || null;
  }

  function isElementVisible(element) {
    if (!element) {
      return false;
    }

    const style = window.getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }

    return element.getClientRects().length > 0;
  }

  function queryVisible(selector, root = document) {
    return Array.from(root.querySelectorAll(selector)).find((element) =>
      isElementVisible(element),
    );
  }

  function queryDeleteButton() {
    const overlay = document.querySelector(SELECTORS.overlay);
    if (!overlay) {
      return null;
    }

    const explicitDeleteButton = queryVisible(SELECTORS.deleteButton, overlay);
    if (explicitDeleteButton) {
      return explicitDeleteButton;
    }

    return (
      Array.from(overlay.querySelectorAll("button")).find((button) => {
        if (!isElementVisible(button)) {
          return false;
        }

        if (button.closest(SELECTORS.dialogContainer)) {
          return false;
        }

        const text = (button.textContent || "").trim().toLowerCase();
        const aria = (button.getAttribute("aria-label") || "")
          .trim()
          .toLowerCase();
        return text.includes("delete") || aria.includes("delete");
      }) || null
    );
  }

  function queryConfirmButton() {
    const dialog = Array.from(
      document.querySelectorAll(SELECTORS.dialogContainer),
    ).find(
      (el) =>
        el.classList.contains("mdc-dialog--open") ||
        (isElementVisible(el) && el.getAttribute("aria-hidden") !== "true"),
    );

    if (!dialog) {
      return null;
    }

    const explicitConfirmButton = queryVisible(SELECTORS.confirmButton, dialog);
    if (explicitConfirmButton) {
      return explicitConfirmButton;
    }

    return (
      Array.from(dialog.querySelectorAll("button")).find((button) => {
        const text = (button.textContent || "").trim().toLowerCase();
        const aria = (button.getAttribute("aria-label") || "")
          .trim()
          .toLowerCase();
        return (
          text.includes("delete") ||
          text.includes("confirm") ||
          aria.includes("delete") ||
          aria.includes("confirm")
        );
      }) || null
    );
  }

  function isClickable(element) {
    return (
      !!element &&
      !element.disabled &&
      element.getAttribute("aria-disabled") !== "true"
    );
  }

  async function waitForClickable(selector, timeout = WAIT.actionTimeout) {
    const button = await waitForSelector(selector, timeout);
    const started = Date.now();

    while (!isClickable(button)) {
      if (Date.now() - started > timeout) {
        throw new Error(`Timed out waiting for clickable element: ${selector}`);
      }

      await delay(50);
    }

    return button;
  }

  function triggerClick(element) {
    if (!element) {
      return;
    }

    element.scrollIntoView({ block: "center", inline: "center" });
    element.focus({ preventScroll: true });

    const mouseDown = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      buttons: 1,
    });
    const mouseUp = new MouseEvent("mouseup", {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      buttons: 0,
    });
    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      button: 0,
      buttons: 0,
    });

    if (window.PointerEvent) {
      const pointerDown = new PointerEvent("pointerdown", {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerType: "mouse",
        isPrimary: true,
        button: 0,
        buttons: 1,
      });
      element.dispatchEvent(pointerDown);
    }
    element.dispatchEvent(mouseDown);
    if (window.PointerEvent) {
      const pointerUp = new PointerEvent("pointerup", {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerType: "mouse",
        isPrimary: true,
        button: 0,
        buttons: 0,
      });
      element.dispatchEvent(pointerUp);
    }
    element.dispatchEvent(mouseUp);
    element.dispatchEvent(click);

    if (isClickable(element)) {
      element.click();
    }
  }

  function waitForSelector(selector, timeout = WAIT.actionTimeout) {
    return new Promise((resolve, reject) => {
      const existing = queryVisible(selector);
      if (existing) {
        resolve(existing);
        return;
      }

      const observer = new MutationObserver(() => {
        const element = queryVisible(selector);
        if (element) {
          observer.disconnect();
          clearTimeout(timer);
          resolve(element);
        }
      });

      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
      });

      const timer = setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Timed out waiting for: ${selector}`));
      }, timeout);
    });
  }

  function hasOpenDialog() {
    const confirmButton = queryConfirmButton();
    if (confirmButton) {
      return true;
    }

    const dialogs = Array.from(
      document.querySelectorAll(SELECTORS.dialogContainer),
    );

    return dialogs.some((dialog) => {
      const isAriaHidden = dialog.getAttribute("aria-hidden") === "true";
      const isOpenClass = dialog.classList.contains("mdc-dialog--open");
      const isVisible = isElementVisible(dialog);
      return !isAriaHidden && (isOpenClass || isVisible);
    });
  }

  async function confirmUntilDialogCloses(timeout = WAIT.confirmTimeout) {
    const started = Date.now();
    let lastClickAt = 0;

    while (hasOpenDialog()) {
      throwIfStopRequested();

      const now = Date.now();
      if (now - started > timeout) {
        throw new Error(
          `Timed out waiting for disappearance: ${SELECTORS.dialogContainer}`,
        );
      }

      if (now - lastClickAt >= 500) {
        const confirmButton = queryConfirmButton();
        if (confirmButton && isClickable(confirmButton)) {
          triggerClick(confirmButton);
          lastClickAt = now;
        }
      }

      await delay(WAIT.short);
    }
  }

  async function deleteConversation(checkbox) {
    throwIfStopRequested();

    const actionButton = findActionButton(checkbox);
    if (!actionButton) {
      throw new Error("Could not find conversation action menu.");
    }

    triggerClick(actionButton);

    const deleteButton =
      queryDeleteButton() ||
      (await waitForClickable(
        `${SELECTORS.overlay} ${SELECTORS.deleteButton}`,
        WAIT.actionTimeout,
      ));

    await delay(WAIT.short);
    throwIfStopRequested();
    triggerClick(deleteButton);

    const confirmButton =
      queryConfirmButton() ||
      (await waitForClickable(
        `${SELECTORS.dialogContainer} ${SELECTORS.confirmButton}`,
        WAIT.actionTimeout,
      ));

    await delay(WAIT.short);
    throwIfStopRequested();
    triggerClick(confirmButton);

    await confirmUntilDialogCloses();
    await delay(WAIT.medium);
    throwIfStopRequested();
  }

  async function deleteSelectedConversations(selected) {
    let deleted = 0;

    for (const checkbox of selected) {
      throwIfStopRequested();
      await deleteConversation(checkbox);
      deleted += 1;
    }

    removeCheckboxes();

    return { deleted };
  }

  const actions = {
    toggle() {
      const result = toggleCheckboxesVisibility();

      if (result.mode === "removed") {
        return {
          ok: true,
          message: `Removed ${result.total} checkboxes.`,
        };
      }

      return {
        ok: true,
        message: `Checkboxes ready: ${result.total} conversations, ${result.added} added.`,
      };
    },
    selectAll() {
      const existing = getAllCheckboxes().length;

      if (existing === 0) {
        ensureCheckboxes();
      }

      const result = setSelectionState(true);
      return {
        ok: true,
        message: `Selected ${result.selected} conversations.`,
      };
    },
    selectNone() {
      const total = getAllCheckboxes().length;
      if (total === 0) {
        return {
          ok: true,
          message: "No checkboxes to clear.",
        };
      }

      const result = setSelectionState(false);
      return {
        ok: true,
        message: `Selection cleared. 0 of ${result.total} selected.`,
      };
    },
    async delete() {
      stopRequested = false;

      const selectedCount = getSelectedCheckboxes().length;
      if (selectedCount === 0) {
        return {
          ok: false,
          message: "Select at least one conversation before deleting.",
        };
      }

      const result = await deleteSelectedConversations(getSelectedCheckboxes());
      return {
        ok: true,
        message: `Deleted ${result.deleted} conversations.`,
      };
    },
    stop() {
      stopRequested = true;
      setTimeout(() => {
        window.location.reload();
      }, 100);

      return {
        ok: true,
        message: "Stopping deletion and reloading page...",
      };
    },
  };

  browser.runtime.onMessage.addListener(async (message) => {
    try {
      if (!message || !actions[message.action]) {
        return { ok: false, message: "Unknown action." };
      }

      return await actions[message.action]();
    } catch (error) {
      return { ok: false, message: error.message || "Operation failed." };
    }
  });
})();
