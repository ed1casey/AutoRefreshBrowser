chrome.runtime.onInstalled.addListener(() => {
    // Инициализация или миграция данных при установке
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'start') {
        startRefreshing(request.urls);
    } else if (request.action === 'stop') {
        stopRefreshing();
    }
    return true;
});

function startRefreshing(urls) {
    stopRefreshing(); // Очищаем существующие будильники

    urls.forEach((entry, index) => {
        const alarmName = `refreshAlarm${index}`;
        const periodInMinutes = entry.interval / 60; // Конвертируем секунды в минуты
        chrome.alarms.create(alarmName, { periodInMinutes });
        // Сохраняем URL в хранилище
        chrome.storage.local.set({ [alarmName]: entry.url });
    });
}


function stopRefreshing() {
    chrome.alarms.clearAll();
    // Очищаем сохранённые URL
    chrome.storage.local.clear();
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
    const alarmName = alarm.name;
    const result = await chrome.storage.local.get(alarmName);
    const url = result[alarmName];
    if (url) {
        const tabs = await chrome.tabs.query({ url: url + '*' });
        if (tabs.length > 0) {
            for (let tab of tabs) {
                await chrome.tabs.reload(tab.id);
            }
        } else {
            // Открываем URL, если вкладка не найдена
            await chrome.tabs.create({ url });
        }
    }
});

