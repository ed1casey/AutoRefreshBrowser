document.addEventListener('DOMContentLoaded', () => {
    const urlContainer = document.getElementById('urlContainer');
    const addUrlButton = document.getElementById('addUrlButton');
    const toggleButton = document.getElementById('toggleButton');
    const messageDiv = document.getElementById('message');
    const instructionLink = document.getElementById('instructionLink');
    const instructionContent = document.getElementById('instructionContent');

    let isRunning = false;
    const maxUrls = 5;

    // Загрузка сохранённых данных
    chrome.storage.sync.get(['urls', 'isRunning'], (data) => {
        urlContainer.innerHTML = '';

        if (data.urls && data.urls.length > 0) {
            data.urls.forEach((entry) => {
                addUrlEntry(entry.url, entry.interval, entry.unit);
            });
        } else {
            // Если сохранённых ссылок нет, добавляем одно пустое поле
            addUrlEntry();
        }

        if (data.isRunning) {
            isRunning = data.isRunning;
        }

        updateToggleButton(); // Обновляем состояние кнопок
    });

    // Обработка нажатия кнопки "Добавить ссылку"
    addUrlButton.addEventListener('click', () => {
        const urlEntries = urlContainer.querySelectorAll('.urlEntry');
        if (urlEntries.length < maxUrls) {
            addUrlEntry();
            saveUrls(); // Сохраняем после добавления нового поля
        } else {
            showMessage('Нельзя добавить более 5 ссылок.', 'error');
        }
    });

    // Обработка нажатия кнопки "Запустить/Остановить"
    toggleButton.addEventListener('click', () => {
        const urls = [];
        const urlEntries = urlContainer.querySelectorAll('.urlEntry');

        // Удаляем пустые поля перед запуском
        let emptyFieldsRemoved = false;
        urlEntries.forEach((entry) => {
            const urlInput = entry.querySelector('.urlInput');
            const intervalInput = entry.querySelector('.intervalInput');
            const unitSelect = entry.querySelector('.unitSelect');
            const url = urlInput.value.trim();
            let interval = parseInt(intervalInput.value, 10);
            const unit = unitSelect.value;

            if (!url || !interval || interval < 1) {
                // Удаляем пустое или некорректное поле
                entry.remove();
                emptyFieldsRemoved = true;
            } else {
                // Конвертируем интервал в секунды
                switch (unit) {
                    case 'мин':
                        interval *= 60;
                        break;
                    case 'час':
                        interval *= 3600;
                        break;
                    // По умолчанию оставляем секунды
                }

                if (interval < 30) {
                    showMessage('Интервал не может быть меньше 30 секунд.', 'error');
                    return;
                }

                urls.push({ url, interval });
            }
        });

        if (emptyFieldsRemoved) {
            saveUrls(); // Обновляем сохранённые данные
            showMessage('Пустые или некорректные поля были удалены перед запуском.', 'info');
        }

        if (urls.length === 0) {
            showMessage('Нет данных для запуска обновления.', 'error');
            return;
        }

        // Сохранение данных и запуск обновления
        chrome.storage.sync.set({ urls, isRunning: !isRunning }, () => {
            isRunning = !isRunning;
            if (isRunning) {
                // Запуск обновления
                chrome.runtime.sendMessage({ action: 'start', urls });
                showMessage('Обновление запущено.', 'success');
            } else {
                // Остановка обновления
                chrome.runtime.sendMessage({ action: 'stop' });
                showMessage('Обновление остановлено.', 'info');
            }
            updateToggleButton();
        });
    });

    // Функция для отображения сообщений
    function showMessage(text, type = 'error') {
        messageDiv.textContent = text;
        messageDiv.className = 'message';
        if (type === 'error') {
            messageDiv.classList.add('error');
        } else if (type === 'success') {
            messageDiv.classList.add('success');
        } else if (type === 'info') {
            messageDiv.classList.add('info');
        } else {
            messageDiv.classList.add('message');
        }
        // Скрываем сообщение через 5 секунд
        setTimeout(() => {
            messageDiv.textContent = '';
            messageDiv.className = 'message';
        }, 5000);
    }

    // Функция для сохранения текущих ссылок
    function saveUrls() {
        const urls = [];
        const urlEntries = urlContainer.querySelectorAll('.urlEntry');

        for (let entry of urlEntries) {
            const urlInput = entry.querySelector('.urlInput');
            const intervalInput = entry.querySelector('.intervalInput');
            const unitSelect = entry.querySelector('.unitSelect');
            const url = urlInput.value.trim();
            const interval = intervalInput.value;
            const unit = unitSelect ? unitSelect.value : 'сек'; // По умолчанию секунды

            urls.push({ url, interval, unit });
        }

        // Сохраняем все поля, включая пустые
        chrome.storage.sync.set({ urls });
    }

    // Функция для добавления нового поля ввода URL и интервала
    function addUrlEntry(url = '', interval = '', unit = 'сек') {
        const urlEntry = document.createElement('div');
        urlEntry.classList.add('urlEntry');

        const urlInput = document.createElement('input');
        urlInput.type = 'url';
        urlInput.classList.add('urlInput');
        urlInput.placeholder = 'Введите URL';
        urlInput.value = url;

        const intervalInput = document.createElement('input');
        intervalInput.type = 'number';
        intervalInput.classList.add('intervalInput');
        intervalInput.placeholder = 'Интервал';
        intervalInput.min = '1';
        intervalInput.value = interval;

        const unitSelect = document.createElement('select');
        unitSelect.classList.add('unitSelect');

        const units = ['сек', 'мин', 'час'];
        units.forEach((u) => {
            const option = document.createElement('option');
            option.value = u;
            option.textContent = u;
            if (u === unit) {
                option.selected = true;
            }
            unitSelect.appendChild(option);
        });

        // Обработчики событий для сохранения при изменении
        urlInput.addEventListener('input', saveUrls);
        intervalInput.addEventListener('input', saveUrls);
        unitSelect.addEventListener('change', saveUrls);

        // Создание кнопки "Удалить"
        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.textContent = 'Удалить';
        removeButton.classList.add('removeButton');
        removeButton.addEventListener('click', () => {
            urlEntry.remove();
            saveUrls();
        });

        // Устанавливаем состояние кнопки "Удалить" в зависимости от isRunning
        if (isRunning) {
            removeButton.disabled = true;
            removeButton.style.opacity = '0.5';
        }

        // Добавление элементов в urlEntry
        urlEntry.appendChild(urlInput);
        urlEntry.appendChild(intervalInput);
        urlEntry.appendChild(unitSelect);
        urlEntry.appendChild(removeButton);

        urlContainer.appendChild(urlEntry);
    }

    // Функция для обновления состояния кнопок
    function updateToggleButton() {
        if (isRunning) {
            toggleButton.textContent = 'Остановить';
            toggleButton.style.backgroundColor = '#f44336'; // Красный цвет
            addUrlButton.disabled = true; // Отключаем кнопку "Добавить ссылку"
            addUrlButton.style.opacity = '0.5'; // Делаем кнопку полупрозрачной

            // Отключаем все кнопки "Удалить"
            const removeButtons = document.querySelectorAll('.removeButton');
            removeButtons.forEach((button) => {
                button.disabled = true;
                button.style.opacity = '0.5'; // Делаем кнопку полупрозрачной
            });
        } else {
            toggleButton.textContent = 'Запустить';
            toggleButton.style.backgroundColor = '#008CBA'; // Синий цвет
            addUrlButton.disabled = false; // Включаем кнопку "Добавить ссылку"
            addUrlButton.style.opacity = '1'; // Возвращаем непрозрачность

            // Включаем все кнопки "Удалить"
            const removeButtons = document.querySelectorAll('.removeButton');
            removeButtons.forEach((button) => {
                button.disabled = false;
                button.style.opacity = '1'; // Возвращаем непрозрачность
            });
        }
    }


    // Обработчик для ссылки "Инструкция"
    instructionLink.addEventListener('click', (e) => {
        e.preventDefault(); // Предотвращаем переход по ссылке
        if (instructionContent.style.display === 'none') {
            instructionContent.style.display = 'block';
        } else {
            instructionContent.style.display = 'none';
        }
    });
});