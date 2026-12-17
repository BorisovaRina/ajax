# Билет №2

## Теоретические вопросы

### 1. Как устроен HTTP-запрос и HTTP-ответ (стартовая строка, заголовки, тело)?

Протокол HTTP основан на текстовых (или бинарных в HTTP/2+) сообщениях, которые имеют схожую структуру из трех частей: **стартовая строка**, **заголовки** и **тело** (тело отделяется от заголовков пустой строкой).

**HTTP-запрос (Request):**
1. **Стартовая строка (Request Line):** содержит HTTP-метод (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), путь к ресурсу (URI) и версию протокола.
   * *Пример:* `GET /recipes/search?q=pizza HTTP/1.1`
2. **Заголовки (Headers):** пары «ключ: значение», передающие метаданные о запросе (домен, тип содержимого, токены авторизации, кеширование и т. д.).
   * *Пример:*
     ```http
     Host: dummyjson.com
     Accept: application/json
     Content-Type: application/json
     ```
3. **Тело (Body):** необязательная часть, содержащая передаваемые на сервер данные (обычно используется в `POST`, `PUT`, `PATCH`). В `GET`-запросах тела нет.

**HTTP-ответ (Response):**
1. **Стартовая строка (Status Line):** содержит версию протокола, числовой код состояния и текстовую расшифровку статуса.
   * *Пример:* `HTTP/1.1 200 OK`
2. **Заголовки (Headers):** метаданные от сервера (тип возвращаемого контента, размер, cookies, правила CORS и кеширования).
   * *Пример:*
     ```http
     Content-Type: application/json; charset=utf-8
     Content-Length: 1245
     ```
3. **Тело (Body):** полезная нагрузка ответа (JSON-данные, HTML-страница, изображение и т. д.). В некоторых ответах (например, `204 No Content`) тело отсутствует.

---

### 2. Назначение `async/await` и как обрабатывать ошибки при работе с ним.

**Назначение:**
`async/await` — это синтаксический сахар над промисами (`Promise`), который позволяет писать асинхронный код так, чтобы он выглядел и читался как синхронный. Это избавляет от длинных цепочек `.then().catch()` и улучшает читаемость.
* Ключевое слово **`async`** перед функцией гарантирует, что функция всегда вернет `Promise`.
* Ключевое слово **`await`** можно использовать только внутри `async`-функции. Оно приостанавливает выполнение текущей функции до тех пор, пока промис не завершится (`fulfilled` или `rejected`), и возвращает его результат.

**Обработка ошибок:**
1. **Блок `try / catch / finally` (основной способ):**
   ```javascript
   async function loadData() {
     try {
       const response = await fetch("https://dummyjson.com/recipes/1");
       if (!response.ok) {
         throw new Error(`HTTP ошибка: ${response.status}`);
       }
       const data = await response.json();
       console.log(data);
     } catch (error) {
       console.error("Ошибка при загрузке:", error.message);
     } finally {
       console.log("Запрос завершен");
     }
   }
   ```
   > **Важно:** `fetch` отклоняет промис только при сетевых сбоях. Ошибки `404` или `500` нужно проверять вручную через `if (!response.ok)`.
2. **Метод `.catch()` при вызове функции:** так как `async`-функция возвращает промис, ошибку можно перехватить снаружи:
   ```javascript
   loadData().catch((err) => console.error(err));
   ```

---

### 3. Зачем нужен `AbortController` и в каких сценариях его применяют?

`AbortController` — это встроенный Web API для отмены одного или нескольких асинхронных операций (чаще всего запросов `fetch`).

Он создает объект контроллера с:
* свойством `controller.signal` — передается в `fetch(url, { signal: controller.signal })`;
* методом `controller.abort(reason)` — вызывает отмену, после чего `fetch` выбрасывает исключение с именем `AbortError`.

**Основные сценарии применения:**
1. **Живой поиск (autocomplete / search-as-you-type):** при вводе нового символа предыдущий еще не завершившийся запрос отменяется, чтобы избежать состояния гонки (*race condition*), когда старый ответ приходит позже нового и перезаписывает актуальные данные.
2. **Таймаут запроса:** отмена зависшего запроса, если сервер не ответил за отведенное время (например, через `setTimeout(() => controller.abort(), 5000)`).
3. **Размонтирование компонента / переход на другую страницу:** чтобы не обновлять DOM-элементы, которых уже нет, и не тратить ресурсы браузера.
4. **Кнопка «Отмена»:** возможность пользователю вручную прервать долгую загрузку файла или отчета.

---

### 4. В чем разница между отправкой данных через `JSON.stringify` и `FormData`?

| Характеристика | `JSON.stringify(obj)` | `FormData` |
| :--- | :--- | :--- |
| **Формат передачи** | Текстовая строка JSON | Пары «ключ — значение», включая бинарные данные |
| **Заголовок `Content-Type`** | Нужно указывать **вручную**: `application/json` | Браузер выставляет **автоматически**: `multipart/form-data; boundary=...` (вручную ставить нельзя!) |
| **Передача файлов** | Не подходит (нужно кодировать в Base64, что сильно увеличивает размер) | Предназначен для файлов (`<input type="file">`, `Blob`) |
| **Типы данных** | Сохраняет числа, булевы значения, `null`, вложенные объекты и массивы | Преобразует все примитивы в строки (кроме `File`/`Blob`) |
| **Когда использовать** | Стандартные REST API запросы (создание/обновление сущностей) | Загрузка файлов, отправка классических HTML-форм |

---

### 5. Чем `Promise.all` отличается от `Promise.allSettled`?

Оба метода запускают массив промисов параллельно и возвращают общий промис, но по-разному реагируют на ошибки:

* **`Promise.all(promises)` — принцип «всё или ничего» (fail-fast):**
  * Если **все** промисы выполнились успешно, возвращает массив их значений.
  * Если **хотя бы один** промис завершился ошибкой (`rejected`), `Promise.all` **немедленно** завершается с этой ошибкой, игнорируя результаты остальных запросов.
  * *Сценарий:* когда данные жестко зависят друг от друга и без любого из запросов продолжить работу невозможно.

* **`Promise.allSettled(promises)` — независимое завершение всех:**
  * Всегда ждет завершения **всех** промисов (неважно, успешно или с ошибкой).
  * Никогда не переходит в состояние `rejected`.
  * Возвращает массив объектов с полем `status`:
    * при успехе: `{ status: "fulfilled", value: результат }`
    * при ошибке: `{ status: "rejected", reason: ошибка }`
  * *Сценарий:* загрузка независимых блоков интерфейса (дашборды, профиль + задачи + уведомления), когда при падении одного блока остальные должны отобразиться.

---

## Практические задания

### Задание 1. Поиск рецептов с отменой предыдущего запроса (`AbortController`)

**URL:** `https://dummyjson.com/recipes/search?q=`

#### `task1.html`
```html
<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Билет 2 — Поиск рецептов</title>
    <style>
      body { font-family: sans-serif; max-width: 640px; margin: 24px auto; padding: 0 16px; }
      input { width: 100%; padding: 10px; font-size: 16px; box-sizing: border-box; }
      .status { margin: 12px 0; color: #555; }
      .error { color: #c0392b; }
      .card { border: 1px solid #ddd; border-radius: 6px; padding: 12px; margin-bottom: 8px; }
    </style>
  </head>
  <body>
    <input id="searchInput" type="search" placeholder="Введите название рецепта (например, pizza)..." />
    <div id="status" class="status">Введите запрос для поиска</div>
    <div id="results"></div>

    <script>
      const API_URL = "https://dummyjson.com/recipes/search?q=";
      const input = document.getElementById("searchInput");
      const statusEl = document.getElementById("status");
      const resultsEl = document.getElementById("results");

      let currentController = null;
      let debounceTimer = null;

      function setStatus(text, isError = false) {
        statusEl.textContent = text;
        statusEl.className = isError ? "status error" : "status";
      }

      function renderRecipes(recipes) {
        resultsEl.replaceChildren();

        if (recipes.length === 0) {
          setStatus("Ничего не найдено");
          return;
        }

        setStatus(`Найдено рецептов: ${recipes.length}`);
        const fragment = document.createDocumentFragment();

        for (const item of recipes) {
          const card = document.createElement("div");
          card.className = "card";

          const title = document.createElement("strong");
          title.textContent = item.name;

          const meta = document.createElement("div");
          meta.textContent = `Кухня: ${item.cuisine} | Подготовка: ${item.prepTimeMinutes} мин.`;

          card.append(title, meta);
          fragment.appendChild(card);
        }

        resultsEl.appendChild(fragment);
      }

      async function fetchRecipes(query) {
        // Отменяем предыдущий незавершенный запрос
        if (currentController) {
          currentController.abort();
        }

        const controller = new AbortController();
        currentController = controller;

        resultsEl.replaceChildren();
        setStatus("Загрузка...");

        try {
          const url = `${API_URL}${encodeURIComponent(query)}`;
          const response = await fetch(url, { signal: controller.signal });

          if (!response.ok) {
            throw new Error(`Ошибка сервера: HTTP ${response.status}`);
          }

          const data = await response.json();
          renderRecipes(data.recipes || []);
        } catch (err) {
          // Игнорируем ошибку отмены предыдущего запроса
          if (err.name === "AbortError") {
            return;
          }
          setStatus(`Ошибка загрузки: ${err.message}`, true);
        }
      }

      input.addEventListener("input", (e) => {
        const query = e.target.value.trim();
        clearTimeout(debounceTimer);

        if (!query) {
          if (currentController) currentController.abort();
          resultsEl.replaceChildren();
          setStatus("Введите запрос для поиска");
          return;
        }

        debounceTimer = setTimeout(() => fetchRecipes(query), 350);
      });
    </script>
  </body>
</html>
```

---

### Задание 2. Параллельная загрузка профиля и задач через `Promise.allSettled`

**URL:**
* Профиль: `https://dummyjson.com/users/1`
* Задачи: `https://dummyjson.com/todos/user/1`

#### `task2.html`
```html
<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Билет 2 — Promise.allSettled</title>
    <style>
      body { font-family: sans-serif; max-width: 640px; margin: 24px auto; padding: 0 16px; }
      .block { border: 1px solid #ddd; border-radius: 6px; padding: 14px; margin-bottom: 16px; }
      .error { color: #c0392b; }
      ul { padding-left: 20px; margin: 8px 0 0; }
      li { margin-bottom: 6px; }
    </style>
  </head>
  <body>
    <section id="profileBlock" class="block">Загрузка профиля...</section>
    <section id="todosBlock" class="block">Загрузка задач...</section>

    <script>
      const BASE_URL = "https://dummyjson.com";
      const profileBlock = document.getElementById("profileBlock");
      const todosBlock = document.getElementById("todosBlock");

      async function fetchJson(endpoint) {
        const response = await fetch(`${BASE_URL}${endpoint}`);
        if (!response.ok) {
          throw new Error(`HTTP ошибка: ${response.status}`);
        }
        return response.json();
      }

      async function loadDashboard() {
        const [profileRes, todosRes] = await Promise.allSettled([
          fetchJson("/users/1"),
          fetchJson("/todos/user/1"),
        ]);

        // Независимая обработка блока профиля
        profileBlock.replaceChildren();
        if (profileRes.status === "fulfilled") {
          const user = profileRes.value;
          const title = document.createElement("h3");
          title.textContent = `${user.firstName} ${user.lastName}`;

          const info = document.createElement("p");
          info.textContent = `Email: ${user.email} | Возраст: ${user.age}`;

          profileBlock.append(title, info);
        } else {
          profileBlock.classList.add("error");
          profileBlock.textContent = `Не удалось загрузить профиль: ${profileRes.reason.message}`;
        }

        // Независимая обработка блока задач
        todosBlock.replaceChildren();
        if (todosRes.status === "fulfilled") {
          const todos = todosRes.value.todos || [];
          const title = document.createElement("h3");
          title.textContent = `Задачи пользователя (${todos.length})`;

          const list = document.createElement("ul");
          for (const item of todos) {
            const li = document.createElement("li");
            const mark = item.completed ? "[x]" : "[ ]";
            li.textContent = `${mark} ${item.todo}`;
            list.appendChild(li);
          }

          todosBlock.append(title, list);
        } else {
          todosBlock.classList.add("error");
          todosBlock.textContent = `Не удалось загрузить задачи: ${todosRes.reason.message}`;
        }
      }

      loadDashboard();
    </script>
  </body>
</html>
```
