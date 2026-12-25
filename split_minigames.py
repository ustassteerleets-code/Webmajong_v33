import os
import re

# Укажите здесь точное имя вашего текущего файла со всеми мини-играми
SOURCE_FILE = "minigames.js"

FILENAMES = [
    "01_memory.js",
    "02_thimbles.js",
    "03_runner.js",
    "04_wolf_eggs.js",
    "05_tanks.js",
    "06_fifteen.js",
    "07_blackjack.js",
    "08_tetris.js",
    "09_arkanoid.js",
    "10_solitaire.js",
    "11_swim.js",
    "12_wires.js",
]

with open(SOURCE_FILE, "r", encoding="utf-8") as f:
    content = f.read()

# Разрезаем файл по каждому объявлению window.WEB_MINIGAMES.push({
parts = re.split(r'(?=(?://[^\n]*\n)?window\.WEB_MINIGAMES\.push\(\{)', content)
parts = [p.strip() for p in parts if p.strip()]

if len(parts) < 2:
    raise ValueError("Не удалось найти блоки window.WEB_MINIGAMES.push({ в файле!")

core_code = parts[0]
games_code = parts[1:]

# 1. Сохраняем ядро MG_UI
with open("minigames_core.js", "w", encoding="utf-8") as f:
    f.write(core_code + "\n")

# 2. Создаём папку minigames и раскладываем игры по файлам
os.makedirs("minigames", exist_ok=True)
script_tags = ['  <script src="minigames_core.js"></script>']

for idx, game_src in enumerate(games_code):
    fname = FILENAMES[idx] if idx < len(FILENAMES) else f"{idx + 1:02d}_minigame.js"

    # Встраиваем покадровую анимацию медузы в 11-ю игру ("Подводный заплыв")
    if fname == "11_swim.js":
        game_src = game_src.replace(
            'const chosenFish = FISH_SKINS[Math.floor(Math.random() * FISH_SKINS.length)];',
            'const chosenFish = FISH_SKINS[Math.floor(Math.random() * FISH_SKINS.length)];\n'
            '    const JELLY_FRAMES = ["jelly_1.png", "jelly_2.png", "jelly_3.png"];'
        )
        old_jelly_block = """        } else {
          // Медуза
          ctx.fillStyle = "#e040fb";
          ctx.strokeStyle = "#f8bbd0";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(o.x + o.w / 2, o.y + 18, 18, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          for (let t = 0; t < 4; t++) {
            const tx = o.x + 8 + t * 7;
            ctx.beginPath();
            ctx.moveTo(tx, o.y + 18);
            ctx.lineTo(tx + Math.sin(o.phase + t) * 4, o.y + o.h);
            ctx.stroke();
          }
        }"""
        new_jelly_block = """        } else {
          // Медуза (анимация по кадрам jelly_1..3.png с векторной заглушкой)
          const jellyImgs = JELLY_FRAMES.map(fn => MG_UI.getImage(fn)).filter(Boolean);
          if (jellyImgs.length > 0) {
            const frameIdx = Math.floor(now / 160) % jellyImgs.length;
            ctx.drawImage(jellyImgs[frameIdx], o.x, o.y, o.w, o.h);
          } else {
            ctx.fillStyle = "#e040fb";
            ctx.strokeStyle = "#f8bbd0";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(o.x + o.w / 2, o.y + 18, 18, Math.PI, 0);
            ctx.fill();
            ctx.stroke();
            for (let t = 0; t < 4; t++) {
              const tx = o.x + 8 + t * 7;
              ctx.beginPath();
              ctx.moveTo(tx, o.y + 18);
              ctx.lineTo(tx + Math.sin(o.phase + t) * 4, o.y + o.h);
              ctx.stroke();
            }
          }
        }"""
        game_src = game_src.replace(old_jelly_block, new_jelly_block)
        game_src = game_src.replace(
            'MG_UI.preload(FISH_SKINS.map(f => f.img), () => drawScene(performance.now()));',
            'MG_UI.preload([...FISH_SKINS.map(f => f.img), ...JELLY_FRAMES], () => drawScene(performance.now()));'
        )

    out_path = os.path.join("minigames", fname)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(game_src + "\n")

    script_tags.append(f'  <script src="minigames/{fname}"></script>')

print(f"Успешно создано файлов: {len(games_code)} в папке minigames/ + minigames_core.js\n")
print("Замените подключение старого файла мини-игр в index.html на эти строки:\n")
print("\n".join(script_tags))
