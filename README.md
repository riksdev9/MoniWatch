# MoniWatch

**Forget about pointless losses. Keep your money in balance.**

MoniWatch is an open-source desktop application for tracking personal and business finances. It provides a simple workspace for recording income and expenses, monitoring balances, managing savings goals, and reviewing financial activity.

The application is built with C# and WPF, with a web-based interface powered by Microsoft WebView2.

---

## Features

### Personal Finance
- Track income and expenses.
- Monitor your current balance.
- View recent transactions.
- Create and track savings goals.
- Set up recurring income and expenses.

### Business Finance
- Create a business profile.
- Record business income and expenses.
- Categorize financial transactions.
- Monitor revenue, expenses, estimated profit, and profit margin.
- Review cash flow over 30 days, 90 days, or 12 months.
- View income and expense breakdowns by category.
- Access recent business transactions.

### Customization
- Russian and English interface.
- Dark and light themes.
- Optional interface animations.
- Selectable currencies: RUB, TMT, USD, and KZT.

### Local Data Storage
- User profile and transaction history are stored locally.
- Application data is saved in JSON format.
- No account registration or cloud synchronization is required.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| C# | Application logic |
| .NET 8 | Runtime and framework |
| WPF | Windows desktop application |
| Microsoft WebView2 | Web-based interface |
| HTML | Interface structure |
| CSS | Interface styling |
| JavaScript | Interface interactions |
| NAudio | Audio playback |
| WPF-UI | UI components |

---

## Requirements

- Windows operating system.
- .NET 8 SDK.
- Microsoft Edge WebView2 Runtime.
- Internet connection is not required for basic local transaction tracking.

## Installation and Build

1. Clone the repository:

   ```bash
   git clone https://github.com/riksdev9/MoniWatch.git
   ```

2. Open the project directory:

   ```bash
   cd MoniWatch
   ```

3. Restore dependencies:

   ```bash
   dotnet restore
   ```

4. Build the application:

   ```bash
   dotnet build
   ```

5. Run the application:

   ```bash
   dotnet run
   ```

You can also open `MyWpfApp.csproj` in Visual Studio and run the project there.

---

## Data Storage

MoniWatch stores its profile locally in the following location:

```text
%LOCALAPPDATA%\MoniWatch\profile.mw
```

The profile contains application settings, balance information, transactions, recurring operations, and savings goals.

**Important:** Changing the selected currency changes the currency symbol only. It does not automatically convert existing amounts.

---

## Financial Disclaimer

MoniWatch provides an overview based on manually entered financial transactions. Its business analytics are intended for management and personal tracking purposes.

It does not generate official accounting statements, calculate tax obligations, or replace professional accounting software.

---

## Project Status

MoniWatch is an independent software project developed as part of a personal programming portfolio.

Contributions, suggestions, and feedback are welcome.

---

## Author

**Developer:** [@riksdev9](https://github.com/riksdev9)

**Repository:** https://github.com/riksdev9/MoniWatch

---

# MoniWatch — Русская версия

**Забудьте о бессмысленных потерях. Держите свои финансы под контролем.**

MoniWatch — настольное приложение с открытым исходным кодом для учёта личных и бизнес-финансов. Оно предоставляет удобное пространство для записи доходов и расходов, контроля баланса, управления целями накопления и анализа финансовых операций.

Приложение разработано на C# и WPF, а его интерфейс работает на базе Microsoft WebView2.

---

## Возможности

### Личные финансы
- Учёт доходов и расходов.
- Контроль текущего баланса.
- Просмотр последних операций.
- Создание и отслеживание целей накопления.
- Настройка регулярных доходов и расходов.

### Финансы бизнеса
- Создание бизнес-профиля.
- Учёт поступлений и расходов компании.
- Категоризация финансовых операций.
- Контроль выручки, расходов, расчётной прибыли и рентабельности.
- Анализ движения денежных средств за 30 дней, 90 дней или 12 месяцев.
- Просмотр структуры доходов и расходов по категориям.
- Просмотр последних бизнес-операций.

### Персонализация
- Русский и английский интерфейс.
- Тёмная и светлая темы.
- Возможность отключить анимации.
- Выбор валюты: RUB, TMT, USD и KZT.

### Локальное хранение данных
- Профиль и история операций хранятся локально.
- Данные приложения сохраняются в формате JSON.
- Регистрация аккаунта и облачная синхронизация не требуются.

---

## Используемые технологии

| Технология | Назначение |
|---|---|
| C# | Логика приложения |
| .NET 8 | Платформа разработки |
| WPF | Настольное приложение |
| Microsoft WebView2 | Веб-интерфейс |
| HTML | Структура интерфейса |
| CSS | Стилизация интерфейса |
| JavaScript | Интерактивность |
| NAudio | Воспроизведение звука |
| WPF-UI | Компоненты интерфейса |

---

## Системные требования

- Операционная система Windows.
- .NET 8 SDK.
- Microsoft Edge WebView2 Runtime.
- Для базового локального учёта финансов подключение к интернету не требуется.

## Установка и сборка

1. Клонируйте репозиторий:

   ```bash
   git clone https://github.com/riksdev9/MoniWatch.git
   ```

2. Перейдите в папку проекта:

   ```bash
   cd MoniWatch
   ```

3. Восстановите зависимости:

   ```bash
   dotnet restore
   ```

4. Соберите приложение:

   ```bash
   dotnet build
   ```

5. Запустите приложение:

   ```bash
   dotnet run
   ```

Также проект можно открыть через `MyWpfApp.csproj` в Visual Studio и запустить непосредственно из среды разработки.

---

## Хранение данных

MoniWatch хранит профиль пользователя локально по следующему пути:

```text
%LOCALAPPDATA%\MoniWatch\profile.mw
```

Профиль содержит настройки приложения, информацию о балансе, историю операций, регулярные доходы и расходы, а также цели накопления.

**Важно:** При смене валюты изменяется только её обозначение. Автоматической конвертации уже введённых сумм не происходит.

---

## Финансовое предупреждение

MoniWatch предоставляет сводную информацию на основе вручную внесённых финансовых операций. Аналитика бизнес-финансов предназначена для управленческого учёта и общего контроля денежных потоков.

Приложение не формирует официальную бухгалтерскую или налоговую отчётность, не рассчитывает налоговые обязательства и не заменяет профессиональное бухгалтерское программное обеспечение.

---

## Статус проекта

MoniWatch — независимый программный проект, разработанный в рамках личного портфолио.

Предложения по улучшению, отзывы и участие в развитии проекта приветствуются.

---

## Автор

**Разработчик:** [@riksdev9](https://github.com/riksdev9)

**Репозиторий:** https://github.com/riksdev9/MoniWatch
