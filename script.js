const startButton = document.getElementById("startButton");
const startMenu = document.getElementById("startMenu");
const aboutWindow = document.getElementById("aboutWindow");
const desktop = document.querySelector(".desktop");
const clock = document.getElementById("clock");
const startItems = document.querySelectorAll(".start-item");
const pixelCursor = document.getElementById("pixelCursor");
const desktopIcons = document.querySelectorAll(".desktop-icon[data-open-app]");
const taskbarApps = document.getElementById("taskbarApps");
const appWindows = Array.from(document.querySelectorAll(".window[data-app-id]"));
const windowTitlebars = document.querySelectorAll(".window .titlebar");

let isDragging = false;
let pointerOffsetX = 0;
let pointerOffsetY = 0;
let activePointerId = null;
let draggedWindow = null;
let draggedTitlebar = null;
let highestWindowZIndex = 50;

function getWindowByAppId(appId) {
	return appWindows.find((windowEl) => windowEl.dataset.appId === appId) ?? null;
}

function getTaskButtonByAppId(appId) {
	return taskbarApps.querySelector(`.task-button[data-app-id="${appId}"]`);
}

function createTaskbarButton(windowEl) {
	const appId = windowEl.dataset.appId;
	if (!appId || getTaskButtonByAppId(appId)) {
		return;
	}

	const appName = windowEl.dataset.appName || `${appId}.exe`;
	const taskButton = document.createElement("button");
	taskButton.type = "button";
	taskButton.className = "task-button";
	taskButton.dataset.appId = appId;
	taskButton.textContent = appName;
	taskButton.addEventListener("click", () => {
		toggleWindowByAppId(appId);
	});
	taskbarApps.appendChild(taskButton);
}

function removeTaskbarButtonByAppId(appId) {
	const taskButton = getTaskButtonByAppId(appId);
	if (taskButton) {
		taskButton.remove();
	}
}

function bringWindowToFront(windowEl) {
	highestWindowZIndex += 1;
	windowEl.style.zIndex = String(highestWindowZIndex);
}

function updateTaskbarActiveStates() {
	const taskButtons = taskbarApps.querySelectorAll(".task-button[data-app-id]");
	taskButtons.forEach((button) => {
		const appId = button.dataset.appId;
		const windowEl = getWindowByAppId(appId);
		const isOpen = Boolean(windowEl && !windowEl.hidden);
		button.classList.toggle("is-active", isOpen);
	});
}

function setWindowOpenState(windowEl, shouldOpen) {
	windowEl.hidden = !shouldOpen;
	if (shouldOpen) {
		bringWindowToFront(windowEl);
	}
	updateTaskbarActiveStates();
}

function ensureWindowRunning(windowEl) {
	windowEl.dataset.running = "true";
	createTaskbarButton(windowEl);
}

function openWindow(windowEl) {
	ensureWindowRunning(windowEl);
	setWindowOpenState(windowEl, true);
}

function minimizeWindow(windowEl) {
	ensureWindowRunning(windowEl);
	setWindowOpenState(windowEl, false);
}

function closeWindow(windowEl) {
	windowEl.dataset.running = "false";
	setWindowOpenState(windowEl, false);
	removeTaskbarButtonByAppId(windowEl.dataset.appId);
}

function maximizeWindow(windowEl) {
	const taskbarHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--taskbar-height"), 10) || 44;
	const maxHeight = Math.max(0, desktop.clientHeight - taskbarHeight);

	windowEl.dataset.prevLeft = windowEl.style.left || "";
	windowEl.dataset.prevTop = windowEl.style.top || "";
	windowEl.dataset.prevWidth = windowEl.style.width || "";
	windowEl.dataset.prevHeight = windowEl.style.height || "";

	windowEl.style.left = "0px";
	windowEl.style.top = "0px";
	windowEl.style.width = `${desktop.clientWidth}px`;
	windowEl.style.height = `${maxHeight}px`;
	windowEl.classList.add("is-maximized");
	windowEl.dataset.maximized = "true";
	bringWindowToFront(windowEl);
}

function restoreWindow(windowEl) {
	windowEl.style.left = windowEl.dataset.prevLeft || "";
	windowEl.style.top = windowEl.dataset.prevTop || "";
	windowEl.style.width = windowEl.dataset.prevWidth || "";
	windowEl.style.height = windowEl.dataset.prevHeight || "";
	windowEl.classList.remove("is-maximized");
	windowEl.dataset.maximized = "false";
	bringWindowToFront(windowEl);
}

function toggleWindowMaximize(windowEl) {
	if (windowEl.dataset.maximized === "true") {
		restoreWindow(windowEl);
		return;
	}
	maximizeWindow(windowEl);
}

function toggleWindowByAppId(appId) {
	const windowEl = getWindowByAppId(appId);
	if (!windowEl) {
		return;
	}
	if (windowEl.hidden) {
		openWindow(windowEl);
		return;
	}
	minimizeWindow(windowEl);
}

function openWindowByAppId(appId) {
	const windowEl = getWindowByAppId(appId);
	if (!windowEl) {
		return;
	}
	openWindow(windowEl);
}

function initializeTaskbarButtons() {
	taskbarApps.innerHTML = "";
	appWindows.forEach((windowEl) => {
		if (windowEl.hidden) {
			windowEl.dataset.running = "false";
			return;
		}
		windowEl.dataset.running = "true";
		createTaskbarButton(windowEl);
	});

	updateTaskbarActiveStates();
}

function updatePixelCursorPosition(event) {
	if (!pixelCursor) {
		return;
	}
	pixelCursor.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
}

function setPixelCursorVisible(visible) {
	if (!pixelCursor) {
		return;
	}
	pixelCursor.style.opacity = visible ? "1" : "0";
}

function toggleStartMenu(forceOpen) {
	const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : startMenu.hasAttribute("hidden");
	if (shouldOpen) {
		startMenu.removeAttribute("hidden");
		startButton.setAttribute("aria-expanded", "true");
	} else {
		startMenu.setAttribute("hidden", "");
		startButton.setAttribute("aria-expanded", "false");
	}
}

function openAboutWindow() {
	openWindow(aboutWindow);
}

function closeAboutWindow() {
	closeWindow(aboutWindow);
}

function updateClock() {
	const now = new Date();
	const time = now.toLocaleTimeString("pt-BR", {
		hour: "2-digit",
		minute: "2-digit",
	});
	const date = now.toLocaleDateString("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
	});
	clock.innerHTML = `<span class="clock-time">${time}</span><span class="clock-date">${date}</span>`;
	clock.setAttribute("aria-label", `Relogio do sistema ${time} ${date}`);
}

function clampPosition(windowEl, nextX, nextY) {
	const desktopRect = desktop.getBoundingClientRect();
	const windowRect = windowEl.getBoundingClientRect();
	const taskbarHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--taskbar-height"), 10) || 44;
	const minX = 0;
	const minY = 0;
	const maxX = Math.max(minX, desktopRect.width - windowRect.width);
	const maxY = Math.max(minY, desktopRect.height - windowRect.height - taskbarHeight);

	return {
		x: Math.min(Math.max(nextX, minX), maxX),
		y: Math.min(Math.max(nextY, minY), maxY),
	};
}

startButton.addEventListener("click", () => {
	toggleStartMenu();
});

document.addEventListener("click", (event) => {
	const target = event.target;
	if (!startMenu.contains(target) && !startButton.contains(target)) {
		toggleStartMenu(false);
	}
});

desktopIcons.forEach((iconButton) => {
	iconButton.addEventListener("dblclick", () => {
		const appId = iconButton.dataset.openApp;
		openWindowByAppId(appId);
	});
});

document.querySelectorAll(".window-close").forEach((closeButton) => {
	closeButton.addEventListener("click", () => {
		const windowEl = closeButton.closest(".window");
		if (!windowEl) {
			return;
		}
		if (windowEl === aboutWindow && isDragging) {
			stopDragging();
		}
		closeWindow(windowEl);
	});
});

document.querySelectorAll(".window-minimize").forEach((minimizeButton) => {
	minimizeButton.addEventListener("click", () => {
		const windowEl = minimizeButton.closest(".window");
		if (!windowEl) {
			return;
		}
		if (windowEl === aboutWindow && isDragging) {
			stopDragging();
		}
		minimizeWindow(windowEl);
	});
});

document.querySelectorAll(".window-maximize").forEach((maximizeButton) => {
	maximizeButton.addEventListener("click", () => {
		const windowEl = maximizeButton.closest(".window");
		if (!windowEl) {
			return;
		}
		if (windowEl === aboutWindow && isDragging) {
			stopDragging();
		}
		toggleWindowMaximize(windowEl);
	});
});

startItems.forEach((item) => {
	item.addEventListener("click", () => {
		const appId = item.dataset.openApp;
		if (appId) {
			openWindowByAppId(appId);
		}
		toggleStartMenu(false);
	});
});

function stopDragging() {
	isDragging = false;
	document.body.classList.remove("is-dragging");
	if (activePointerId !== null && draggedTitlebar && draggedTitlebar.hasPointerCapture(activePointerId)) {
		draggedTitlebar.releasePointerCapture(activePointerId);
	}
	activePointerId = null;
	draggedWindow = null;
	draggedTitlebar = null;
}

windowTitlebars.forEach((titlebar) => {
	titlebar.addEventListener("pointerdown", (event) => {
		if (event.target.closest(".window-control")) {
			return;
		}
		if (event.button !== 0) {
			return;
		}

		const windowEl = titlebar.closest(".window");
		if (!windowEl || windowEl.dataset.maximized === "true") {
			return;
		}

		isDragging = true;
		activePointerId = event.pointerId;
		draggedWindow = windowEl;
		draggedTitlebar = titlebar;
		document.body.classList.add("is-dragging");
		const rect = windowEl.getBoundingClientRect();
		pointerOffsetX = event.clientX - rect.left;
		pointerOffsetY = event.clientY - rect.top;

		windowEl.style.transform = "none";
		titlebar.setPointerCapture(event.pointerId);
	});
});

window.addEventListener("pointermove", (event) => {
	if (!isDragging) {
		return;
	}
	if (activePointerId !== event.pointerId) {
		return;
	}
	if (!draggedWindow) {
		return;
	}
	if ((event.buttons & 1) !== 1) {
		stopDragging();
		return;
	}

	const desktopRect = desktop.getBoundingClientRect();
	const nextX = event.clientX - desktopRect.left - pointerOffsetX;
	const nextY = event.clientY - desktopRect.top - pointerOffsetY;
	const clamped = clampPosition(draggedWindow, nextX, nextY);
	draggedWindow.style.left = `${clamped.x}px`;
	draggedWindow.style.top = `${clamped.y}px`;
});

window.addEventListener("pointerup", (event) => {
	if (activePointerId !== event.pointerId) {
		return;
	}
	stopDragging();
});

window.addEventListener("pointercancel", (event) => {
	if (activePointerId !== event.pointerId) {
		return;
	}
	stopDragging();
});

window.addEventListener("blur", () => {
	if (isDragging) {
		stopDragging();
	}
	setPixelCursorVisible(false);
});

window.addEventListener("pointermove", (event) => {
	updatePixelCursorPosition(event);
	setPixelCursorVisible(true);
});

window.addEventListener("pointerdown", (event) => {
	updatePixelCursorPosition(event);
	setPixelCursorVisible(true);
});

window.addEventListener("pointerleave", () => {
	setPixelCursorVisible(false);
});

window.addEventListener("pointerenter", (event) => {
	updatePixelCursorPosition(event);
	setPixelCursorVisible(true);
});

updateClock();
setInterval(updateClock, 1000);
initializeTaskbarButtons();
openWindow(aboutWindow);
