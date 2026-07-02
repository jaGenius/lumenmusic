# Chef Music — Electron Desktop App

Десктопный музыкальный плеер в стиле Spotify Premium.  
Написан на React + Vite + Electron. Музыка из SoundCloud (локальный скрейп, только для личного использования).

## Возможности

- 🎵 Стриминг треков с SoundCloud (через автоматический client_id)
- 🔍 Поиск треков в реальном времени
- 🎚️ 10-полосный параметрический эквалайзер + 8 пресетов
- 🌊 Плавный кроссфейд между треками (0–12 сек, настраивается)
- 📝 Синхронизированные тексты песен (lrclib.net)
- ❤️ Лайки (хранятся локально)
- 🎨 5 тем: Лаванда, Персик, Мята, Роза, Ночь
- 🪟 Нативная рамка окна (без Chrome titlebar)
- 📦 Сборка в .exe (Windows) или .dmg (macOS)

## Установка и запуск

### Требования
- Node.js 18+
- npm или yarn

### Установка зависимостей

```bash
npm install
```

### Режим разработки

```bash
npm run dev
```

Откроется Vite dev-сервер + Electron окно одновременно.

### Сборка

**Windows (.exe установщик):**
```bash
npm run dist:win
```

**macOS (.dmg):**
```bash
npm run dist:mac
```

**Linux (.AppImage):**
```bash
npm run dist:linux
```

Готовые файлы появятся в папке `release/`.

## Структура проекта

```
chef-music-electron/
├── electron/
│   ├── main.js          # Main process: IPC, SoundCloud scraping, окно
│   └── preload.js       # Preload: безопасный мост renderer ↔ main
├── src/
│   ├── components/      # React компоненты UI
│   ├── lib/
│   │   ├── audio-engine.ts   # Web Audio: EQ + кроссфейд
│   │   ├── player-store.ts   # Zustand: состояние плеера
│   │   └── theme-store.ts    # Zustand: темы
│   ├── App.tsx          # Корневой компонент
│   └── main.tsx         # React entry point
├── package.json
└── vite.config.ts
```

## Заметки

- SoundCloud client_id кешируется на 1 час, обновляется автоматически
- Лайки сохраняются в localStorage браузера Electron
- Для crossfade нужен прямой аудио-поток (не iframe)
