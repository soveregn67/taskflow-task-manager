import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

type HealthResponse = { status: "ok" };
type Theme = "dark" | "light";
type Language = "ru" | "en";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";
const apiRootUrl = apiBaseUrl.replace(/\/api\/v1\/?$/, "");
const apiDocsUrl = apiRootUrl + "/docs";

async function loadHealth(path: "/health/live" | "/health/ready"): Promise<HealthResponse> {
  const response = await fetch(apiBaseUrl + path);
  if (!response.ok) throw new Error("API returned HTTP " + response.status);
  return response.json() as Promise<HealthResponse>;
}

const translations = {
  ru: {
    overview: "Обзор", services: "Сервисы", apiDocs: "API-документация", checking: "Проверка API",
    unavailable: "API недоступен", connected: "API подключён", operational: "Работает",
    phase: "КОММЕРЧЕСКАЯ ПЛАТФОРМА / ЭТАП 01", eyebrow: "СОВРЕМЕННАЯ ОСНОВА",
    title1: "Создано для", title2: "торговли без компромиссов.",
    description: "Надёжная основа для электронной торговли: асинхронный API, целостные данные и интерфейс для масштабирования.",
    view: "Посмотреть платформу", docs: "Документация API", system: "ОБЗОР СИСТЕМЫ",
    status: "Статус платформы", api: "Commerce API", postgres: "PostgreSQL", redis: "Redis",
    online: "Онлайн", checkingDb: "Проверка", ready: "Готово", unavailableDb: "Недоступен",
    compose: "Сервис Compose", flow: "ПОТОК ЗАПРОСА", live: "ЖИВАЯ ОСНОВА",
    capabilities: "Возможности основания", foundation: "ОСНОВА", refresh: "Обновить",
    serviceTitle: "Сервисы платформы", serviceDescription: "Все компоненты и точки проверки базовой архитектуры в одном месте.",
    endpoint: "Конечная точка", result: "Результат", liveness: "Живость процесса", readiness: "Готовность базы данных",
    openSwagger: "Открыть Swagger UI", openEndpoint: "Открыть ответ", copyEndpoint: "Копировать",
    copied: "Скопировано", docsTitle: "API-документация", docsDescription: "Изучайте доступные маршруты и проверяйте ответы прямо в Swagger UI.",
    baseUrl: "Базовый URL", healthGroup: "Группа Health", liveUrl: "GET /health/live", readyUrl: "GET /health/ready",
  },
  en: {
    overview: "Overview", services: "Services", apiDocs: "API docs", checking: "Checking API",
    unavailable: "API unavailable", connected: "API connected", operational: "Operational",
    phase: "COMMERCE PLATFORM / PHASE 01", eyebrow: "MODERN FOUNDATION",
    title1: "Built for", title2: "commerce that lasts.",
    description: "A dependable foundation for e-commerce: asynchronous APIs, transactional data, and an interface ready to scale.",
    view: "View platform", docs: "API documentation", system: "SYSTEM OVERVIEW",
    status: "Platform status", api: "Commerce API", postgres: "PostgreSQL", redis: "Redis",
    online: "Online", checkingDb: "Checking", ready: "Ready", unavailableDb: "Unavailable",
    compose: "Compose service", flow: "REQUEST FLOW", live: "LIVE FOUNDATION",
    capabilities: "Foundation capabilities", foundation: "FOUNDATION", refresh: "Refresh",
    serviceTitle: "Platform services", serviceDescription: "All components and health checks for the base architecture in one place.",
    endpoint: "Endpoint", result: "Result", liveness: "Process liveness", readiness: "Database readiness",
    openSwagger: "Open Swagger UI", openEndpoint: "Open response", copyEndpoint: "Copy",
    copied: "Copied", docsTitle: "API documentation", docsDescription: "Explore available routes and inspect responses in Swagger UI.",
    baseUrl: "Base URL", healthGroup: "Health group", liveUrl: "GET /health/live", readyUrl: "GET /health/ready",
  },
};

export function App() {
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem("commercecore-theme") === "light" ? "light" : "dark");
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem("commercecore-language") === "en" ? "en" : "ru");
  const [activeSection, setActiveSection] = useState("overview");
  const [copiedEndpoint, setCopiedEndpoint] = useState("");
  const text = translations[language];

  const health = useQuery({ queryKey: ["api-health", "live"], queryFn: () => loadHealth("/health/live"), refetchInterval: 15_000, retry: false });
  const readiness = useQuery({ queryKey: ["api-health", "ready"], queryFn: () => loadHealth("/health/ready"), refetchInterval: 15_000, retry: false });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("commercecore-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("commercecore-language", language);
  }, [language]);

  useEffect(() => {
    const syncSection = () => setActiveSection(window.location.hash.slice(1) || "overview");
    syncSection();
    window.addEventListener("hashchange", syncSection);
    return () => window.removeEventListener("hashchange", syncSection);
  }, []);

  const connectionLabel = health.isPending ? text.checking : health.isError ? text.unavailable : text.connected;
  const connectionStatus = health.isError ? "error" : health.isPending ? "pending" : "ready";
  const dbLabel = readiness.isPending ? text.checkingDb : readiness.isError ? text.unavailableDb : text.ready;

  const copyEndpoint = async (endpoint: string) => {
    await navigator.clipboard.writeText(endpoint);
    setCopiedEndpoint(endpoint);
    window.setTimeout(() => setCopiedEndpoint(""), 1500);
  };

  const healthEndpoints = [
    { method: "GET", name: text.liveness, path: "/health/live", url: apiBaseUrl + "/health/live", state: health },
    { method: "GET", name: text.readiness, path: "/health/ready", url: apiBaseUrl + "/health/ready", state: readiness },
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link aria-label="CommerceCore home" className="brand" to="/">
          <span className="brand-mark">CC</span><span className="brand-name">CommerceCore</span>
        </Link>

        <nav aria-label={language === "ru" ? "Основная навигация" : "Main navigation"} className="main-nav">
          <a className={`nav-link ${activeSection === "overview" ? "nav-link--active" : ""}`} href="#overview">{text.overview}</a>
          <a className={`nav-link ${activeSection === "services" ? "nav-link--active" : ""}`} href="#services">{text.services}</a>
          <a className={`nav-link ${activeSection === "api-docs" ? "nav-link--active" : ""}`} href="#api-docs">{text.apiDocs}</a>
        </nav>

        <div className="header-actions">
          <div aria-live="polite" className={`connection connection--${connectionStatus}`}><span className="connection-dot" /><span>{connectionLabel}</span></div>
          <div aria-label={language === "ru" ? "Язык" : "Language"} className="language-toggle" role="group">
            <button className={language === "ru" ? "language-active" : ""} onClick={() => setLanguage("ru")} type="button">RU</button>
            <button className={language === "en" ? "language-active" : ""} onClick={() => setLanguage("en")} type="button">EN</button>
          </div>
          <div aria-label="Theme" className="theme-toggle" role="group">
            <button aria-label="Dark theme" aria-pressed={theme === "dark"} className={`theme-icon ${theme === "dark" ? "theme-icon--active" : ""}`} onClick={() => setTheme("dark")} title="Dark theme" type="button"><span aria-hidden="true">☾</span></button>
            <button aria-label="Light theme" aria-pressed={theme === "light"} className={`theme-icon ${theme === "light" ? "theme-icon--active" : ""}`} onClick={() => setTheme("light")} title="Light theme" type="button"><span aria-hidden="true">☀</span></button>
          </div>
        </div>
      </header>

      <main>
        <section aria-labelledby="hero-title" className="hero" id="overview">
          <div className="hero-copy">
            <p className="eyebrow"><span /> {text.phase}</p>
            <h1 id="hero-title">{text.title1}<br />{text.title2}</h1>
            <p className="hero-description">{text.description}</p>
            <div className="hero-actions">
              <a className="primary-link" href="#services">{text.view} <span aria-hidden="true">↘</span></a>
              <a className="secondary-link" href="#api-docs">{text.docs}</a>
            </div>
          </div>

          <div className="system-panel">
            <div className="system-panel-header">
              <div><p className="panel-kicker">{text.system}</p><h2>{text.status}</h2></div>
              <span className={`health-badge health-badge--${connectionStatus}`}><span /> {connectionStatus === "ready" ? text.operational : connectionLabel}</span>
            </div>
            <div className="metric-grid">
              <article className="metric-card"><span className="metric-index">01</span><div><p>{text.api}</p><strong>{connectionStatus === "ready" ? text.online : connectionLabel}</strong></div><span className={`metric-light metric-light--${connectionStatus}`} /></article>
              <article className="metric-card"><span className="metric-index">02</span><div><p>{text.postgres}</p><strong>{dbLabel}</strong></div><span className={`metric-light metric-light--${readiness.isError ? "error" : readiness.isPending ? "pending" : "ready"}`} /></article>
              <article className="metric-card"><span className="metric-index">03</span><div><p>{text.redis}</p><strong>{text.compose}</strong></div><span className="metric-light metric-light--jobs" /></article>
            </div>
            <div className="architecture">
              <div className="architecture-label"><span>{text.flow}</span><span>{text.live}</span></div>
              <div className="architecture-flow" aria-label="Frontend to API to PostgreSQL"><span className="flow-node">React</span><span className="flow-line"><i /></span><span className="flow-node flow-node--accent">FastAPI</span><span className="flow-line"><i /></span><span className="flow-node">Postgres</span></div>
            </div>
          </div>
        </section>

        <section className="foundation-strip" aria-label={text.capabilities}>
          <article><span>01</span><div><strong>API-first</strong><p>{language === "ru" ? "Версионированные HTTP-сервисы" : "Versioned HTTP services"}</p></div></article>
          <article><span>02</span><div><strong>{language === "ru" ? "Целостность данных" : "Data integrity"}</strong><p>{language === "ru" ? "Асинхронный доступ к PostgreSQL" : "Async PostgreSQL access"}</p></div></article>
          <article><span>03</span><div><strong>{language === "ru" ? "Готовность к production" : "Production ready"}</strong><p>{language === "ru" ? "Настройки через переменные среды" : "Environment-backed settings"}</p></div></article>
        </section>

        <section className="details-section" id="services" aria-labelledby="services-title">
          <div className="section-heading"><p className="panel-kicker">{text.services.toUpperCase()}</p><h2 id="services-title">{text.serviceTitle}</h2><p>{text.serviceDescription}</p></div>
          <div className="endpoint-grid">
            {healthEndpoints.map((endpoint) => (
              <article className="endpoint-card" key={endpoint.path}>
                <div className="endpoint-card-head"><span className="http-method">{endpoint.method}</span><span className={`endpoint-state endpoint-state--${endpoint.state.isError ? "error" : endpoint.state.isPending ? "pending" : "ready"}`}>{endpoint.state.isError ? text.unavailableDb : endpoint.state.isPending ? text.checkingDb : text.ready}</span></div>
                <h3>{endpoint.name}</h3><code>{endpoint.path}</code>
                <div className="endpoint-actions"><button type="button" onClick={() => void endpoint.state.refetch()}>{text.refresh}</button><a href={endpoint.url} target="_blank" rel="noreferrer">{text.openEndpoint}</a><button type="button" onClick={() => void copyEndpoint(endpoint.url)}>{copiedEndpoint === endpoint.url ? text.copied : text.copyEndpoint}</button></div>
              </article>
            ))}
          </div>
        </section>

        <section className="docs-section" id="api-docs" aria-labelledby="docs-title">
          <div className="docs-copy"><p className="panel-kicker">{text.healthGroup.toUpperCase()}</p><h2 id="docs-title">{text.docsTitle}</h2><p>{text.docsDescription}</p><a className="primary-link" href={apiDocsUrl} target="_blank" rel="noreferrer">{text.openSwagger}<span aria-hidden="true">↗</span></a></div>
          <div className="docs-panel"><div className="docs-row"><span>{text.baseUrl}</span><code>{apiRootUrl}</code></div><a className="docs-row docs-row--link" href={apiBaseUrl + "/health/live"} target="_blank" rel="noreferrer"><span>{text.liveUrl}</span><b>→</b></a><a className="docs-row docs-row--link" href={apiBaseUrl + "/health/ready"} target="_blank" rel="noreferrer"><span>{text.readyUrl}</span><b>→</b></a></div>
        </section>
      </main>

      <footer className="footer"><span>CommerceCore</span><span>{text.foundation} / 2026</span></footer>
    </div>
  );
}
