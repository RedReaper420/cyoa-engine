# CYOA Engine

Браузерный редактор и плеер ветвящихся историй с фонами, спрайтами и переменными.

## Запуск

Установите Node.js 22 или новее и выполните `npm start` в корне проекта. Откройте [локальное приложение](http://127.0.0.1:4173). Сторонние зависимости не требуются. Порт можно задать переменной окружения `PORT`.

## Игра

При первом запуске открывается история **The Hollow Trail**. Кнопки действий и клавиши **1–9** переводят в следующую сцену. В панели **Story history** каждое посещение сцены хранит свой снимок переменных. Выберите посещение, чтобы восстановить его состояние и продолжить с него. Пройденные ветки остаются в дереве до перезапуска.

## Редактор

1. Нажмите **New** и задайте название истории.
2. На вкладке **Assets** загрузите изображения, а на вкладке **Variables** задайте числовые, логические или текстовые переменные. В поле **Icon** можно выбрать встроенную иконку, изображение из ресурсов или короткий текст, в том числе эмодзи.
3. На вкладке **Scenes** создайте сцены, выберите начальную, заполните описание и назначьте фон. В поле описания можно вывести значение переменной через `{{имя переменной}}`. После переименования редактор покажет новое имя, а подстановка продолжит работать. Добавьте спрайты и настройте их горизонтальное положение, масштаб, эффект и анимацию.
4. Добавьте действия и выберите для каждого сцену назначения. Вкладка **Graph** показывает связи, а нажатие на ноду открывает её для редактирования.
5. Во вкладке **Play** пройдите историю. Правки проекта могут сбросить тестовое прохождение. Смена иконки переменной сохраняет текущую ветку.

У действия могут быть условия доступности и операции над переменными. При переходе сначала выполняются операции действия, затем правила входа в сцену. Правила проверяются по порядку, каждое видит изменения предыдущих. Пустой список условий означает, что правило или действие доступно всегда. У сцены без действий ветка завершается.

## Сохранение и язык

- **Export** скачивает один файл `.cyoa` с JSON, структурой истории и встроенными изображениями. **Open** загружает его в плеер.
- Проект, интерфейсные настройки и текущее прохождение автоматически сохраняются в IndexedDB для этого адреса. Файл экспорта содержит проект истории и открывается с её начальной сцены.
- Интерфейс по умолчанию английский. Переключатель **EN / RU** меняет язык интерфейса. Названия и тексты внутри истории задаёт автор.

## Встроенные иконки переменных

При запуске через `npm start` достаточно положить SVG с прозрачным фоном в [`assets/variable-icons`](assets/variable-icons). Новая иконка появится при следующем открытии меню. Подпись берётся из `<title>` внутри корневого `<svg>`. Если тег отсутствует или пуст, используется имя файла. Цвет задаёт интерфейс. [`catalog.js`](assets/variable-icons/catalog.js) хранит подписи исходных иконок для английского и русского интерфейса.

Истории `.cyoa` хранят имена встроенных иконок. Если соответствующего SVG в папке нет, плеер показывает иконку по умолчанию и сохраняет исходный выбор в истории.

## Иллюстрации демо

[Фон леса](assets/hollow-trail.webp) и [спрайт лисы](assets/forest-fox.webp) созданы встроенным ImageGen и сохранены в WebP.

**Фон.** Stylized concept art, a single wide 3:2 backdrop for an interactive fiction game called The Hollow Trail. An old-growth evergreen forest in the Pacific Northwest at foggy dawn, cinematic realistic painterly environment art. At the center of the image a narrow winding rocky footpath is lit by pale golden sunbeams cutting through towering dark pine trees, dense ferns, moss-covered rocks, drifting mist and forest green needles, foreground edges deep shaded evergreen teal. Strong perspective drawing the eye toward a distant opening. An ancient grounded, slightly uncanny mood. Small patch of fern-lit ground in the lower right. Rich photographic detail, atmospheric depth, sunbeams concentrated toward upper center, muted emerald greens and warm yellow highlights. Scene only, no people, no readable text, no marks, no border.

**Спрайт.** Stylized concept art, a single transparent PNG video-game sprite for the original interactive forest story The Hollow Trail. One small red fox, full body and whole tail visible, standing quietly with body in three-quarter side view looking toward the left of the frame. Photorealistic painterly wildlife illustration with finely detailed rusty orange-brown fur, darker legs, small soft amber reflected light along its back, cool shaded belly, natural anatomy and an alert expression. Warm light comes from upper left. Composed centered with padding on all sides. Isolated cutout on genuine transparent alpha. No foliage, floor, ground, grass, contact shadow, scene, text, frame or watermark.
