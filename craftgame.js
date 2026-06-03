const express = require('express');
const { Anthropic } = require('@anthropic-ai/sdk');

const app = express();
app.use(express.json());

// Инициализируем Claude. Ключ будет спрятан в переменных окружения на хостинге
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY, 
});

// 1. ОТДАЕМ ИНТЕРФЕЙС ИГРОКАМ (БЕЗ ТРЕБОВАНИЯ КЛЮЧА)
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="ru">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Крафт Game — Бесплатный ИИ Генератор</title>
        <style>
            :root {
                --bg-dark: #1e1e2e;
                --sidebar-bg: #11111b;
                --input-bg: #313244;
                --text-main: #cdd6f4;
                --accent: #f5c2e7;
                --accent-hover: #cba6f7;
                --border: #45475a;
            }
            body {
                font-family: 'Segoe UI', system-ui, sans-serif;
                background: var(--bg-dark);
                color: var(--text-main);
                margin: 0;
                display: flex;
                height: 100vh;
                overflow: hidden;
            }
            .sidebar {
                width: 360px;
                background: var(--sidebar-bg);
                padding: 20px;
                display: flex;
                flex-direction: column;
                border-right: 1px solid var(--border);
                box-sizing: border-box;
            }
            h1 { color: #a6e3a1; font-size: 26px; margin: 0 0 5px 0; }
            .subtitle { font-size: 13px; color: #89b4fa; margin-bottom: 20px; }
            textarea {
                flex-grow: 1;
                background: var(--input-bg);
                border: 1px solid var(--border);
                color: var(--text-main);
                padding: 12px;
                border-radius: 8px;
                resize: none;
                margin-bottom: 15px;
                font-size: 14px;
            }
            button {
                background: var(--accent);
                color: #11111b;
                border: none;
                padding: 14px;
                font-weight: bold;
                font-size: 15px;
                border-radius: 8px;
                cursor: pointer;
                transition: 0.2s;
            }
            button:hover { background: var(--accent-hover); }
            .status { display: none; color: #f9e2af; text-align: center; margin-bottom: 12px; }
            .preview-container { flex-grow: 1; background: #ffffff; position: relative; }
            iframe { width: 100%; height: 100%; border: none; background: #fff; display: none; }
            .placeholder-text {
                position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
                color: #585b70; font-size: 18px; text-align: center; line-height: 1.6;
            }
        </style>
    </head>
    <body>
        <div class="sidebar">
            <h1>🎮 Крафт Game</h1>
            <div class="subtitle">Публичная нейросеть для создания игр</div>
            <textarea id="promptInput" placeholder="Напиши, какую HTML-игру скрафтить..."></textarea>
            <div id="statusMessage" class="status">Нейросеть генерирует код... ⚡</div>
            <button id="generateBtn">Скрафтить игру</button>
        </div>
        <div class="preview-container">
            <div id="placeholder" class="placeholder-text">
                Опишите вашу задумку и нажмите кнопку.<br>
                <span style="font-size: 14px; color: #a6adc8;">Ключ не нужен, всё работает на нашем сервере!</span>
            </div>
            <iframe id="outputFrame"></iframe>
        </div>
        <script>
            document.getElementById('generateBtn').addEventListener('click', async () => {
                const prompt = document.getElementById('promptInput').value.trim();
                const status = document.getElementById('statusMessage');
                const iframe = document.getElementById('outputFrame');
                const placeholder = document.getElementById('placeholder');
                
                if (!prompt) return alert('Введите описание игры!');

                status.style.display = 'block';
                placeholder.style.display = 'none';
                iframe.style.display = 'none';
                
                try {
                    // Отправляем запрос на наш защищенный сервер
                    const response = await fetch('/generate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ prompt })
                    });

                    const data = await response.json();
                    if (data.error) throw new Error(data.error);

                    // Запускаем полученную HTML игру
                    const blob = new Blob([data.code], { type: 'text/html' });
                    iframe.src = URL.createObjectURL(blob);
                    iframe.style.display = 'block';
                } catch (error) {
                    alert('Ошибка: ' + error.message);
                    placeholder.style.display = 'block';
                } finally {
                    status.style.display = 'none';
                }
            });
        </script>
    </body>
    </html>
  `);
});

// 2. БЕЗОПАСНЫЙ ОБРАБОТЧИК ЗАПРОСОВ К CLAUDE
app.post('/generate', async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) return res.status(400).json({ error: "Пустой запрос" });

  try {
    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4000,
      system: "Ты — нейросеть 'Крафт Game'. Создавай полноценные, красивые игры на HTML/CSS/JS. Выдавай ТОЛЬКО чистый код HTML. Никаких пояснений, никаких Markdown тегов ```html. Только рабочий код.",
      messages: [{ role: "user", content: prompt }],
    });

    let code = response.content[0].text.trim();
    if (code.startsWith("
```html")) code = code.replace(/^```html/, "").replace(/```$/, "");

    res.json({ code });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Ошибка нейросети. Возможно, закончились лимиты." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Крафт Game активен на порту ${PORT}`));