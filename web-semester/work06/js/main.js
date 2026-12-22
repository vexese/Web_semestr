// Вариант 7 «Редактор объявления».
// Сценарий A — статистика текста, B — черновик в localStorage,
// C — очистка пробелов и копирование результата в буфер обмена.

const STORAGE_KEY = "ad-editor-draft-v1";

/* ===== Сценарий A. Статистика текста ===== */

// Символы считаются по кодовым позициям (Array.from), а не по единицам UTF-16
function countChars(text) {
  return Array.from(text).length;
}

// Слова: непустые фрагменты между пробельными символами.
// Пустая строка и строка из одних пробелов дают 0 слов.
function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

// Непустые строки: строки, в которых есть хотя бы один непробельный символ
function countLines(text) {
  let total = 0;
  for (const line of text.split("\n")) {
    if (line.trim() !== "") total += 1;
  }
  return total;
}

function computeStats(text) {
  return {
    chars: countChars(text),
    words: countWords(text),
    lines: countLines(text),
  };
}

function initStats() {
  const adText = document.querySelector("#adText");
  const stats = document.querySelector("#stats");

  // Событие input: статистика пересчитывается при каждом изменении текста
  function renderStats() {
    const s = computeStats(adText.value);
    stats.textContent =
      `Символы: ${s.chars} · Слова: ${s.words} · Непустые строки: ${s.lines}`;
  }

  adText.addEventListener("input", renderStats);
  renderStats(); // начальное состояние: нулевые показатели
  return { renderStats };
}

/* ===== Сценарий B. Черновик объявления ===== */

function initDraft(onChange) {
  const adText = document.querySelector("#adText");
  const draftStatus = document.querySelector("#draftStatus");

  // Восстановление при загрузке страницы; сбой хранилища не ломает сценарий
  function restoreDraft() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === null) return;
      adText.value = saved;
      draftStatus.textContent = "Черновик восстановлен при загрузке страницы";
      onChange(); // присваивание value не создаёт input — пересчёт явный
    } catch {
      draftStatus.textContent = "Чтение черновика недоступно";
    }
  }

  function saveDraft() {
    try {
      // Пустой текст и текст из пробелов не сохраняются
      if (!adText.value.trim()) {
        draftStatus.textContent = "Пустое объявление не сохраняется";
        return;
      }
      localStorage.setItem(STORAGE_KEY, adText.value);
      draftStatus.textContent = "Черновик сохранён";
    } catch {
      draftStatus.textContent = "Не удалось сохранить черновик";
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      adText.value = "";
      onChange(); // пересчёт статистики после очистки поля
      draftStatus.textContent = "Черновик удалён";
    } catch {
      draftStatus.textContent = "Не удалось удалить черновик";
    }
  }

  document.querySelector("#saveDraft").addEventListener("click", saveDraft);
  document.querySelector("#clearDraft").addEventListener("click", clearDraft);
  restoreDraft();
}

/* ===== Сценарий C. Очистка пробелов и копирование ===== */

// Внутри каждой строки повторные пробелы и табуляции сводятся к одному,
// пробелы по краям строки удаляются; сами переносы строк сохраняются,
// затем чистятся края всего текста
function cleanAdText(text) {
  return text.split("\n")
    .map(line => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .trim();
}

function initPublish() {
  const adText = document.querySelector("#adText");
  const cleanText = document.querySelector("#cleanText");
  const copyStatus = document.querySelector("#copyStatus");

  function prepareClean() {
    const cleaned = cleanAdText(adText.value);
    cleanText.value = cleaned;
    copyStatus.textContent = cleaned
      ? "Текст подготовлен к публикации"
      : "Текст объявления пуст — подготавливать нечего";
  }

  async function copyClean() {
    if (!cleanText.value) {
      copyStatus.textContent =
        "Сначала подготовьте текст кнопкой «Очистить пробелы»";
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API недоступен");
      }
      await navigator.clipboard.writeText(cleanText.value);
      copyStatus.textContent = "Текст скопирован в буфер обмена";
    } catch {
      // Отказ API или запрет разрешения: поле получает фокус и выделение,
      // пользователь копирует текст вручную
      cleanText.focus();
      cleanText.select();
      copyStatus.textContent =
        "Копирование недоступно. Текст выделен — нажмите Ctrl+C или Cmd+C";
    }
  }

  document.querySelector("#prepare").addEventListener("click", prepareClean);
  document.querySelector("#copyClean").addEventListener("click", copyClean);
}

// Инициализация трёх сценариев: каждая — именованная функция
const statsApi = initStats();
initDraft(() => statsApi.renderStats());
initPublish();
