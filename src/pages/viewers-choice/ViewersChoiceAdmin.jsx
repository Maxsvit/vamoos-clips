import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiUrl } from "../../lib/apiOrigin";
import { useAuth } from "../../context/AuthContext";
import { Avatar, TwitchLoginButton, VcHeader, VcState } from "./shared";

async function api(path, body) {
  const r = await fetch(apiUrl(path), {
    method: body ? "POST" : "GET",
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.success) {
    const e = new Error(j.error || `Помилка ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return j;
}

const btn =
  "vc-mono min-h-[36px] cursor-pointer border border-[var(--vc-line)] px-3 text-[11px] text-[var(--vc-fg)] hover:border-[var(--vc-fg)] disabled:opacity-40";

export default function ViewersChoiceAdmin() {
  const { user, loading, login } = useAuth();
  const [tab, setTab] = useState("writeins");
  const [denied, setDenied] = useState("");

  return (
    <div className="vc-root">
      <VcHeader />
      {loading ? (
        <VcState title="Завантаження…" />
      ) : !user ? (
        <VcState title="Адмінка" text="Увійдіть через Twitch акаунтом із VC_ADMIN_LOGINS.">
          <div>
            <TwitchLoginButton onClick={login} accent />
          </div>
        </VcState>
      ) : denied ? (
        <VcState title="Немає доступу" text={denied} />
      ) : (
        <div className="mx-auto max-w-[1320px] px-4 pb-20 pt-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
            <h1 className="vc-display m-0 text-[clamp(32px,4vw,56px)] font-black uppercase leading-none tracking-[-0.03em]">
              Адмінка
            </h1>
            <Link to="/viewers-choice/results" className="vc-mono text-[13px]">
              РЕЗУЛЬТАТИ НАЖИВО ↗
            </Link>
          </div>
          <LiveStats />
          <div className="mb-8 flex flex-wrap border border-[var(--vc-line)]" role="tablist">
            {[
              ["writeins", "Додані глядачами"],
              ["seen", "Автозбір укр. стрімерів"],
              ["online", "Підрахунок і онлайн"],
              ["photos", "Косплей"],
            ].map(([k, t]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`vc-display min-h-[48px] cursor-pointer px-5 text-[13px] font-bold uppercase ${
                  tab === k ? "bg-[var(--vc-fg)] text-[var(--vc-bg)]" : "text-[var(--vc-muted)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "writeins" ? (
            <WriteIns onDenied={setDenied} />
          ) : tab === "seen" ? (
            <Seen onDenied={setDenied} />
          ) : tab === "photos" ? (
            <Photos onDenied={setDenied} />
          ) : (
            <Online onDenied={setDenied} />
          )}
        </div>
      )}
    </div>
  );
}

/** Наживо: скільки людей проголосувало, оновлюється кожні 30 секунд. */
function LiveStats() {
  const [s, setS] = useState(null);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const j = await api("/api/vc/admin/stats");
        if (alive) setS(j);
      } catch {
        /* немає доступу або база недоступна — блок просто не показуємо */
      }
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (!s) return null;
  const max = Math.max(1, ...s.hourly);
  return (
    <section className="mb-8 border border-[var(--vc-line)]" aria-label="Статистика наживо">
      <div className="grid grid-cols-2 lg:grid-cols-4">
        {[
          [s.totalBallots, "ПРОГОЛОСУВАЛО ВСЬОГО"],
          [s.last24h, "ЗА ОСТАННЮ ДОБУ"],
          [s.lastHour, "ЗА ОСТАННЮ ГОДИНУ"],
          [s.changedBallots, "ЗМІНИЛИ СВІЙ ВИБІР"],
        ].map(([v, l], i) => (
          <div key={l} className={`flex flex-col gap-1.5 border-[var(--vc-line)] p-5 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} lg:border-r`}>
            <span className="vc-display text-[36px] font-black leading-none">{Number(v).toLocaleString("uk-UA")}</span>
            <span className="vc-mono text-[11px] text-[var(--vc-muted)]">{l}</span>
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--vc-line)] p-5">
        <span className="vc-mono text-[11px] text-[var(--vc-muted)]">
          НОВІ ГОЛОСИ ПО ГОДИНАХ (ОСТАННІ 24 ГОД) · ДАНІ НА{" "}
          {new Date(s.asOf).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })} · ОНОВЛЮЮТЬСЯ РАЗ НА {s.refreshMinutes} ХВ
        </span>
        <div className="mt-3 flex h-20 items-end gap-1" role="img" aria-label={`Голоси по годинах: ${s.hourly.join(", ")}`}>
          {s.hourly.map((n, i) => (
            <span
              key={i}
              title={`${23 - i === 0 ? "остання година" : `${23 - i} год тому`}: ${n}`}
              className="flex-1 bg-[var(--vc-accent)]"
              style={{ height: `${Math.max(n ? 6 : 2, (n / max) * 100)}%`, opacity: n ? 1 : 0.25 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function WriteIns({ onDenied }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [open, setOpen] = useState(() => new Set());
  const [opened, setOpened] = useState(false);
  const [adds, setAdds] = useState({});
  const [notes, setNotes] = useState({});

  const toggle = (id) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  /* Адмін додає стрімера в номінацію одразу, без глядача (напр. коли пишуть Носочку в особисті). */
  const addManual = async (categoryId) => {
    const value = (adds[categoryId] || "").trim();
    if (!value) return;
    setBusy(`add|${categoryId}`);
    setNotes((n) => ({ ...n, [categoryId]: "" }));
    try {
      const j = await api("/api/vc/admin/override", { categoryId, login: value, status: "approved", add: true });
      setNotes((n) => ({
        ...n,
        [categoryId]: j.already ? `● ${j.displayName} уже є в цій номінації` : `● ${j.displayName} додано, видно всім`,
      }));
      setAdds((a) => ({ ...a, [categoryId]: "" }));
      await load();
    } catch (e) {
      setNotes((n) => ({ ...n, [categoryId]: `✕ ${e.message}` }));
    } finally {
      setBusy("");
    }
  };

  const load = useCallback(async () => {
    try {
      setData(await api("/api/vc/admin/overview"));
      setError("");
    } catch (e) {
      if (e.status === 403) onDenied(e.message);
      else setError(e.message);
    }
  }, [onDenied]);

  useEffect(() => {
    load();
  }, [load]);

  /* Спершу розгорнуті лише номінації, де хтось чекає перевірки. */
  useEffect(() => {
    if (data && !opened) {
      setOpen(new Set(data.categories.filter((c) => c.writeIns.some((n) => !n.visible)).map((c) => c.id)));
      setOpened(true);
    }
  }, [data, opened]);

  const act = async (categoryId, loginName, status) => {
    setBusy(`${categoryId}|${loginName}`);
    try {
      await api("/api/vc/admin/override", { categoryId, login: loginName, status });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  if (error) return <p className="vc-mono text-sm text-[#ff8a7a]">✕ {error}</p>;
  if (!data) return <p className="vc-mono text-sm text-[var(--vc-muted)]">ЗАВАНТАЖЕННЯ…</p>;

  return (
    <div className="flex flex-col gap-10">
      <p className="m-0 text-sm text-[var(--vc-muted)]">
        {data.categories.every((c) => c.writeInReview)
          ? "Кожного стрімера, якого додав глядач, спершу бачить лише він сам. Іншим він з'являється, коли ви натиснете «Схвалити»."
          : data.threshold > 1
            ? `Номінанта, якого додали глядачі, бачать усі, коли його додали ${data.threshold}+ різних людей і мова каналу ${data.languages.join(", ")}.`
            : `Номінанта, якого додав глядач, одразу бачать усі, якщо мова каналу ${data.languages.join(", ")}.`}{" "}
        «Приховати» прибирає з категорії, і голоси за нього не рахуються.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => setOpen(new Set(data.categories.map((c) => c.id)))}>
          РОЗГОРНУТИ ВСІ ↓
        </button>
        <button type="button" className={btn} onClick={() => setOpen(new Set())}>
          ЗГОРНУТИ ВСІ ↑
        </button>
      </div>
      {data.categories.map((c) => {
        const isOpen = open.has(c.id);
        const waiting = c.writeIns.filter((n) => !n.visible).length;
        return (
        <section key={c.id} className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => toggle(c.id)}
            aria-expanded={isOpen}
            className="flex cursor-pointer flex-wrap items-baseline gap-3 border-b border-[var(--vc-line)] pb-3 text-left text-[var(--vc-fg)]"
          >
            <span className="vc-mono text-sm text-[var(--vc-muted)]">{isOpen ? "▾" : "▸"}</span>
            <span className="vc-display text-xl font-bold uppercase">{c.title}</span>
            <span className="vc-mono text-xs font-normal text-[var(--vc-muted)]">
              {c.listCount} ЗІ СПИСКУ · {c.writeIns.length} ДОДАНО ГЛЯДАЧАМИ · {c.hidden.length} ПРИХОВАНО
            </span>
            {waiting > 0 && <span className="vc-mono text-xs text-[#ffe28a]">○ {waiting} ЧЕКАЮТЬ ПЕРЕВІРКИ</span>}
          </button>
          {isOpen && !c.photoCards && (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addManual(c.id);
              }}
            >
              <input
                value={adds[c.id] || ""}
                onChange={(e) => setAdds((a) => ({ ...a, [c.id]: e.target.value }))}
                placeholder="Нік або посилання twitch.tv/…"
                className="vc-mono min-h-[36px] w-full max-w-[320px] border border-[var(--vc-line)] bg-transparent px-3 text-xs text-[var(--vc-fg)] outline-none placeholder:text-[var(--vc-dim)]"
              />
              <button type="submit" className={btn} disabled={!!busy || !(adds[c.id] || "").trim()}>
                {busy === `add|${c.id}` ? "ДОДАЄМО…" : "+ ДОДАТИ В НОМІНАЦІЮ"}
              </button>
              {notes[c.id] && (
                <span className={`vc-mono text-xs ${notes[c.id].startsWith("✕") ? "text-[#ff8a7a]" : "text-[var(--vc-accent)]"}`}>
                  {notes[c.id]}
                </span>
              )}
            </form>
          )}
          {!isOpen ? null : c.writeIns.length === 0 && c.hidden.length === 0 ? (
            c.missingOnTwitch?.length ? null :
            <p className="vc-mono m-0 text-xs text-[var(--vc-dim)]">НІЧОГО НОВОГО</p>
          ) : (
            <div className="border-t border-[var(--vc-line)]">
              {c.writeIns.map((n) => (
                <Row key={n.login} n={n}>
                  <span className={`vc-mono text-xs ${n.visible ? "text-[var(--vc-accent)]" : "text-[#ffe28a]"}`}>
                    {n.visible ? "● ВИДНО ВСІМ" : c.writeInReview ? "○ ЧЕКАЄ ПЕРЕВІРКИ" : n.needsReview ? "○ МАЛИЙ КАНАЛ, ПЕРЕВІРТЕ" : "○ ЧЕКАЄ"} · {n.count}/
                    {data.threshold} · {n.language || "?"}
                    {n.status === "approved" ? " · СХВАЛЕНО" : ""}
                  </span>
                  <span className="flex gap-2">
                    {n.status !== "approved" && (
                      <button type="button" className={btn} disabled={!!busy} onClick={() => act(c.id, n.login, "approved")}>
                        СХВАЛИТИ
                      </button>
                    )}
                    {n.status === "approved" && (
                      <button type="button" className={btn} disabled={!!busy} onClick={() => act(c.id, n.login, "clear")}>
                        СКИНУТИ
                      </button>
                    )}
                    <button type="button" className={btn} disabled={!!busy} onClick={() => act(c.id, n.login, "hidden")}>
                      ПРИХОВАТИ
                    </button>
                  </span>
                </Row>
              ))}
              {c.hidden.map((n) => (
                <Row key={`h-${n.login}`} n={n} dim>
                  <span className="vc-mono text-xs text-[var(--vc-dim)]">✕ ПРИХОВАНО</span>
                  <button type="button" className={btn} disabled={!!busy} onClick={() => act(c.id, n.login, "clear")}>
                    ПОВЕРНУТИ
                  </button>
                </Row>
              ))}
            </div>
          )}
          {isOpen && c.missingOnTwitch?.length > 0 && (
            <p className="vc-mono m-0 border border-[#3a2f12] bg-[#1d1a0a] p-3 text-xs leading-relaxed text-[#ffe28a]">
              НЕ ЗНАЙДЕНО НА TWITCH, ПРИБРАНО З ГОЛОСУВАННЯ ({c.missingOnTwitch.length}):{" "}
              <span className="text-[var(--vc-fg)]">{c.missingOnTwitch.join(", ")}</span>. Канал видалили, забанили або
              змінили нік. Щоб повернути, впишіть новий нік у server/viewers-choice/2026.json.
            </p>
          )}
        </section>
        );
      })}
    </div>
  );
}

/**
 * Підрахунок наживо: кожна номінація — таблиця за кінцевою оцінкою (голоси / ln(онлайн + 1)).
 * Онлайн вписується один раз на стрімера і діє в усіх номінаціях.
 */
function Online({ onDenied }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [drafts, setDrafts] = useState({});
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [top, setTop] = useState(10);
  const [q, setQ] = useState("");

  const load = useCallback(async (fresh) => {
    try {
      setData(await api(`/api/vc/results${fresh === true ? "?fresh=1" : ""}`));
      setError("");
    } catch (e) {
      if (e.status === 403 && !e.message.includes("Результати")) onDenied(e.message);
      else setError(e.message);
    }
  }, [onDenied]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (loginName, value) => {
    setBusy(loginName);
    try {
      await api("/api/vc/admin/avg", { login: loginName, avgViewers: value });
      setDrafts((d) => {
        const n = { ...d };
        delete n[loginName];
        return n;
      });
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const missingTotal = useMemo(() => {
    if (!data) return 0;
    const s = new Set();
    for (const c of data.categories) for (const r of c.ranking.slice(0, top || undefined)) if (r.avgSource == null) s.add(r.login);
    return s.size;
  }, [data, top]);

  if (error && !data) return <p className="vc-mono text-sm text-[#ff8a7a]">✕ {error}</p>;
  if (!data) return <p className="vc-mono text-sm text-[var(--vc-muted)]">ЗАВАНТАЖЕННЯ…</p>;

  const minAvg = data.scoring?.minAvg ?? 10;
  const needle = q.trim().toLowerCase();
  const fmt = (n) => Number(n).toLocaleString("uk-UA");
  const score = (v) => Number(v ?? 0).toFixed(2).replace(".", ",");
  const cell = "vc-mono px-3 py-2.5 text-xs";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-[860px] flex-col gap-2 text-sm leading-relaxed text-[var(--vc-muted)]">
        <p className="m-0">
          Місця рахуються за кінцевою оцінкою: <span className="text-[var(--vc-fg)]">голоси ÷ ln(середній онлайн + 1)</span>.
          Онлайн менший за {minAvg} (або невідомий) рахується як {minAvg}. Вписаний вручну онлайн важливіший за автозбір і
          діє одразу в усіх номінаціях.
        </p>
        <p className="m-0">
          Коли вписувати: можна вже під час голосування, але остаточно — <span className="text-[var(--vc-fg)]">після
          завершення</span>, для тих, хто реально в топі. Відкрий TwitchTracker ↗ біля стрімера, візьми середній онлайн за
          рік і впиши в поле.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="vc-mono text-xs text-[var(--vc-muted)]">
          {data.totalBallots} ГЛЯДАЧІВ ПРОГОЛОСУВАЛО ·{" "}
          <span className={missingTotal ? "text-[#ffe28a]" : ""}>{missingTotal} БЕЗ ОНЛАЙНУ В ПОКАЗАНИХ</span>
        </span>
        <select value={top} onChange={(e) => setTop(Number(e.target.value))} className="vc-mono min-h-[36px] border border-[var(--vc-line)] bg-transparent px-3 pr-9 text-xs text-[var(--vc-fg)]">
          <option value={5}>ТОП-5 у номінації</option>
          <option value={10}>ТОП-10 у номінації</option>
          <option value={0}>УСІ з голосами</option>
        </select>
        <label className="vc-mono flex cursor-pointer items-center gap-2 text-xs text-[var(--vc-fg)]">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          ЛИШЕ БЕЗ ОНЛАЙНУ
        </label>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Пошук за ніком"
          className="vc-mono min-h-[36px] w-full max-w-[220px] border border-[var(--vc-line)] bg-transparent px-3 text-xs text-[var(--vc-fg)] outline-none placeholder:text-[var(--vc-dim)]"
        />
        <button type="button" className={btn} disabled={!!busy} onClick={() => load(true)}>
          ОНОВИТИ ГОЛОСИ ↻
        </button>
        <span className="vc-mono text-[11px] text-[var(--vc-dim)]">
          ГОЛОСИ НА {new Date(data.asOf).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })} · САМІ ОНОВЛЮЮТЬСЯ РАЗ
          НА {data.refreshMinutes} ХВ
        </span>
      </div>
      {error && <p className="vc-mono m-0 text-xs text-[#ff8a7a]">✕ {error}</p>}

      {data.categories.map((c) => {
        const rows = c.ranking
          .slice(0, top || undefined)
          .filter((r) => (!onlyMissing || r.avgSource == null) && (!needle || r.login.includes(needle) || (r.displayName || "").toLowerCase().includes(needle)));
        if (!rows.length && (onlyMissing || needle)) return null;
        return (
          <section key={c.id} className="flex flex-col gap-3">
            <h2 className="vc-display m-0 flex flex-wrap items-baseline gap-3 text-xl font-bold uppercase">
              {c.title}
              <span className="vc-mono text-xs font-normal text-[var(--vc-muted)]">
                {c.totalVotes} ГОЛОСІВ · {c.nomineesWithVotes} З ГОЛОСАМИ
              </span>
            </h2>
            {rows.length === 0 ? (
              <p className="vc-mono m-0 text-xs text-[var(--vc-dim)]">ЩЕ НЕМАЄ ГОЛОСІВ</p>
            ) : (
              <div className="overflow-x-auto border border-[var(--vc-line)]">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[var(--vc-line)] text-[var(--vc-muted)]">
                      <th className={`${cell} font-normal`}>МІСЦЕ</th>
                      <th className={`${cell} font-normal`}>СТРІМЕР</th>
                      <th className={`${cell} text-right font-normal`}>ГОЛОСИ</th>
                      <th className={`${cell} text-right font-normal`}>ОНЛАЙН</th>
                      <th className={`${cell} text-right font-normal`}>ОЦІНКА</th>
                      <th className={`${cell} font-normal`}>ВПИСАТИ ОНЛАЙН ЗА РІК</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const draft = drafts[r.login] ?? "";
                      return (
                        <tr key={r.login} className="border-b border-[var(--vc-line)] last:border-b-0">
                          <td className={`${cell} ${r.place === 1 ? "text-[var(--vc-accent)]" : "text-[var(--vc-muted)]"}`}>#{r.place}</td>
                          <td className="px-3 py-2">
                            <span className="flex items-center gap-3">
                              <Avatar src={r.photoUrl || r.avatarUrl} label={r.login} className="h-8 w-8 shrink-0 text-[10px]" />
                              <span className="flex min-w-0 flex-col">
                                <a
                                  href={`https://twitch.tv/${r.login}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="vc-display truncate text-sm font-bold uppercase text-[var(--vc-fg)] no-underline hover:underline"
                                >
                                  {r.title || r.displayName || r.login}
                                </a>
                                <a
                                  href={`https://twitchtracker.com/${r.login}/statistics`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="vc-mono text-[11px] text-[var(--vc-muted)] no-underline hover:text-[var(--vc-accent)]"
                                >
                                  TWITCHTRACKER ↗
                                </a>
                              </span>
                            </span>
                          </td>
                          <td className={`${cell} text-right text-[var(--vc-fg)]`}>{fmt(r.votes)}</td>
                          <td className={`${cell} text-right`}>
                            {r.avgSource == null ? (
                              <span className="text-[#ffe28a]">НЕВІДОМО</span>
                            ) : (
                              <span className="text-[var(--vc-fg)]">
                                {fmt(r.avgViewers)}{" "}
                                <span className="text-[var(--vc-dim)]">{r.avgSource === "manual" ? "ВРУЧНУ" : "АВТО"}</span>
                              </span>
                            )}
                          </td>
                          <td className={`${cell} text-right font-bold text-[var(--vc-fg)]`}>{score(r.score)}</td>
                          <td className="px-3 py-2">
                            <form
                              className="flex gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (draft.trim()) save(r.login, draft.trim());
                              }}
                            >
                              <input
                                value={draft}
                                onChange={(e) => setDrafts((d) => ({ ...d, [r.login]: e.target.value.replace(/[^\d]/g, "") }))}
                                inputMode="numeric"
                                placeholder={r.avgSource === "manual" ? String(r.avgViewers) : "онлайн"}
                                aria-label={`Середній онлайн ${r.login}`}
                                className="vc-mono min-h-[32px] w-[84px] border border-[var(--vc-line)] bg-transparent px-2 text-xs text-[var(--vc-fg)] outline-none placeholder:text-[var(--vc-dim)]"
                              />
                              <button type="submit" className={btn} disabled={!!busy || !draft.trim()}>
                                ЗБЕРЕГТИ
                              </button>
                              {r.avgSource === "manual" && (
                                <button type="button" className={btn} disabled={!!busy} onClick={() => save(r.login, null)}>
                                  СКИНУТИ
                                </button>
                              )}
                            </form>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Стискаємо фото в браузері: WEBP, довша сторона до 1000 px (~50–80 КБ). */
/** Завантажує фото як <img> — так браузери на телефонах розуміють більше форматів, ніж createImageBitmap. */
function loadImage(file) {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      ok(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      fail(new Error("decode"));
    };
    img.src = url;
  });
}

async function shrinkImage(file) {
  let src = null;
  try {
    src = await createImageBitmap(file);
  } catch {
    try {
      src = await loadImage(file);
    } catch {
      src = null;
    }
  }
  if (!src) {
    /* Не вдалося розібрати в браузері: якщо це звичайний JPG/PNG/WEBP — надсилаємо як є. */
    if (["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 7 * 1024 * 1024) return file;
    throw new Error("Не вдалося прочитати фото. Збережи його як JPG або PNG (наприклад, скриншотом) і спробуй ще раз.");
  }
  const w = src.width || src.naturalWidth;
  const h = src.height || src.naturalHeight;
  const scale = Math.min(1, 1000 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext("2d").drawImage(src, 0, 0, canvas.width, canvas.height);
  src.close?.();
  let blob = await new Promise((ok) => canvas.toBlob(ok, "image/webp", 0.84));
  /* Деякі телефони не вміють WEBP — тоді JPG. */
  if (!blob || blob.type !== "image/webp") blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.86));
  if (blob) return blob;
  if (["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 7 * 1024 * 1024) return file;
  throw new Error("Не вдалося обробити фото. Спробуй інший файл у форматі JPG або PNG.");
}

const emptyForm = { login: "", title: "", caption: "", file: null, preview: "" };

/** Фото-картки (косплей): нік, підписи й фото. Картка одразу з'являється в голосуванні. */
function Photos({ onDenied }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    try {
      const j = await api("/api/vc/admin/photos");
      setData(j);
      setCategoryId((id) => id || j.categories[0]?.id || "");
      setError("");
    } catch (e) {
      if (e.status === 403) onDenied(e.message);
      else setError(e.message);
    }
  }, [onDenied]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => () => form.preview && URL.revokeObjectURL(form.preview), [form.preview]);

  const pickFile = (file) => {
    if (!file) return;
    setForm((f) => ({ ...f, file, preview: URL.createObjectURL(file) }));
  };

  const reset = () => {
    setForm(emptyForm);
    setEditing(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNote("");
    try {
      const blob = form.file ? await shrinkImage(form.file) : null;
      const qs = new URLSearchParams({ categoryId, login: form.login, title: form.title, caption: form.caption });
      let r;
      try {
        r = await fetch(apiUrl(`/api/vc/admin/photo?${qs}`), {
          method: "POST",
          credentials: "include",
          headers: blob ? { "Content-Type": blob.type } : undefined,
          body: blob || undefined,
        });
      } catch (netErr) {
        const mb = blob ? ` (${(blob.size / 1048576).toFixed(1)} МБ, ${blob.type || "без типу"})` : "";
        throw new Error(
          `Не вдалося відправити фото${mb}. Якщо сайт відкрито всередині Telegram чи Instagram, відкрий його у звичайному браузері (Chrome) і спробуй ще раз. [${netErr?.name || "Error"}: ${netErr?.message || "?"}]`
        );
      }
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.success) throw new Error(j.error || `Помилка ${r.status}`);
      setNote(`${j.displayName} ${editing ? "оновлено" : "додано"}. Картка вже в голосуванні.`);
      reset();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Прибрати ${item.title || item.displayName || item.login} з номінації разом із фото?`)) return;
    setBusy(true);
    try {
      await api("/api/vc/admin/photo/delete", { categoryId: item.categoryId, login: item.login });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return error ? (
      <p className="vc-mono text-sm text-[#ff8a7a]">✕ {error}</p>
    ) : (
      <p className="vc-mono text-sm text-[var(--vc-muted)]">ЗАВАНТАЖЕННЯ…</p>
    );
  }
  if (!data.categories.length) {
    return (
      <p className="m-0 text-sm text-[var(--vc-muted)]">
        Немає номінацій з фото-картками. Познач потрібну в server/viewers-choice/2026.json як "photoCards": true.
      </p>
    );
  }

  const items = data.items.filter((x) => x.categoryId === categoryId);
  const field =
    "vc-mono min-h-[44px] w-full border border-[var(--vc-line)] bg-transparent px-3 text-sm text-[var(--vc-fg)] outline-none placeholder:text-[var(--vc-dim)] focus:border-[var(--vc-muted)]";

  return (
    <div className="flex flex-col gap-8">
      {!data.ready && (
        <p className="vc-mono m-0 border border-[#3a2f12] bg-[#1d1a0a] p-3 text-xs leading-relaxed text-[#ffe28a]">
          У SUPABASE ЩЕ НЕМАЄ ТАБЛИЦІ ДЛЯ ФОТО. ВИКОНАЙ server/supabase/viewers_choice.sql У SQL EDITOR.
        </p>
      )}

      {data.categories.length > 1 && (
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={`${field} max-w-[320px]`}>
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      )}

      <form onSubmit={submit} className="grid gap-5 border border-[var(--vc-line)] p-5 sm:grid-cols-[200px_minmax(0,1fr)]">
        <label className="flex aspect-[4/5] w-full max-w-[200px] cursor-pointer items-center justify-center overflow-hidden border border-dashed border-[var(--vc-line)] text-center hover:border-[var(--vc-muted)]">
          {form.preview ? (
            <img src={form.preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="vc-mono px-3 text-xs text-[var(--vc-muted)]">
              {editing ? "НОВЕ ФОТО (НЕОБОВ'ЯЗКОВО)" : "+ ФОТО"}
              <br />
              JPG · PNG · WEBP
            </span>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </label>
        <div className="flex flex-col gap-3">
          <h2 className="vc-display m-0 text-lg font-bold uppercase">{editing ? `Редагувати: ${form.login}` : "Додати косплей"}</h2>
          <input
            value={form.login}
            onChange={(e) => setForm((f) => ({ ...f, login: e.target.value }))}
            placeholder="Нік Twitch, напр. thetremba"
            disabled={editing}
            required
            className={field}
          />
          <input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="Ім'я на картці (необов'язково), напр. TheTremba × NeTremba"
            maxLength={80}
            className={field}
          />
          <input
            value={form.caption}
            onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
            placeholder="Образ, напр. Джейсон і Люсія · GTA 6"
            maxLength={140}
            className={field}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={busy || !form.login.trim() || (!editing && !form.file)}
              className="vc-display min-h-[44px] cursor-pointer bg-[var(--vc-accent)] px-5 text-sm font-bold uppercase text-[var(--vc-bg)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy ? "Зберігаємо…" : editing ? "Зберегти" : "Додати"}
            </button>
            {editing && (
              <button type="button" className={btn} onClick={reset}>
                СКАСУВАТИ
              </button>
            )}
          </div>
          {note && <p className="vc-mono m-0 text-xs text-[var(--vc-accent)]">● {note}</p>}
          {error && <p className="vc-mono m-0 text-xs text-[#ff8a7a]">✕ {error}</p>}
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <span className="vc-mono text-xs text-[var(--vc-muted)]">{items.length} У НОМІНАЦІЇ</span>
        {items.length === 0 ? (
          <p className="vc-mono m-0 text-xs text-[var(--vc-dim)]">ЩЕ НІКОГО НЕМАЄ</p>
        ) : (
          <div className="grid grid-cols-2 border-l border-t border-[var(--vc-line)] sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
            {items.map((x) => (
              <div key={x.login} className="flex flex-col gap-2 border-b border-r border-[var(--vc-line)] p-3">
                <Avatar src={x.photoUrl} label={x.login} className="aspect-[4/5] w-full text-4xl" />
                <span className="vc-display text-sm font-bold uppercase leading-tight">{x.title || x.displayName || x.login}</span>
                {x.caption && <span className="text-xs text-[var(--vc-muted)]">{x.caption}</span>}
                <span className="vc-mono text-[11px] text-[var(--vc-dim)]">twitch.tv/{x.login}</span>
                {x.missing && <span className="vc-mono text-[11px] text-[#ffe28a]">НЕ ЗНАЙДЕНО НА TWITCH</span>}
                <span className="mt-auto flex gap-2 pt-1">
                  <button
                    type="button"
                    className={btn}
                    disabled={busy}
                    onClick={() => {
                      setForm({ ...emptyForm, login: x.login, title: x.title || "", caption: x.caption || "" });
                      setEditing(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    ЗМІНИТИ
                  </button>
                  <button type="button" className={btn} disabled={busy} onClick={() => remove(x)}>
                    ПРИБРАТИ
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ n, dim, children }) {
  return (
    <div
      className={`grid grid-cols-[40px_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-[var(--vc-line)] py-3 sm:grid-cols-[40px_minmax(0,1fr)_auto_auto] ${
        dim ? "opacity-60" : ""
      }`}
    >
      <Avatar src={n.avatarUrl} label={n.login} className="h-10 w-10 text-xs" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <a
          href={`https://twitch.tv/${n.login}`}
          target="_blank"
          rel="noreferrer"
          className="vc-display truncate text-sm font-bold uppercase text-[var(--vc-fg)] no-underline hover:underline"
        >
          {n.displayName || n.login}
        </a>
        <span className="vc-mono flex flex-wrap gap-x-3 text-[11px]">
          <a
            href={`https://twitchtracker.com/${n.login}/statistics`}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--vc-muted)] no-underline hover:text-[var(--vc-accent)]"
          >
            TWITCHTRACKER ↗
          </a>
          <a
            href={`https://twitchtracker.com/${n.login}/games`}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--vc-muted)] no-underline hover:text-[var(--vc-accent)]"
          >
            ІГРИ ↗
          </a>
        </span>
      </span>
      {children}
    </div>
  );
}

const LIMIT = 300;

function Seen({ onDenied }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [catId, setCatId] = useState("");
  const [game, setGame] = useState("");
  const [q, setQ] = useState("");
  const [onlyNew, setOnlyNew] = useState(true);
  const [sort, setSort] = useState("viewers");
  const [minViewers, setMinViewers] = useState(null);
  const [minSightings, setMinSightings] = useState("");
  const [checked, setChecked] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    try {
      const j = await api("/api/vc/admin/seen");
      setData(j);
      setError("");
      setCatId((c) => c || j.categories[0]?.id || "");
      setMinViewers((v) => (v === null ? String(j.minAvgViewers ?? 0) : v));
    } catch (e) {
      if (e.status === 403) onDenied(e.message);
      else setError(e.message);
    }
  }, [onDenied]);

  useEffect(() => {
    load();
  }, [load]);

  const cat = data?.categories.find((c) => c.id === catId);

  const pickCategory = (id) => {
    setCatId(id);
    setChecked(new Set());
    const c = data.categories.find((x) => x.id === id);
    setGame(c?.suggestGames?.[0] || "");
  };

  const filtered = useMemo(() => {
    if (!data) return [];
    const g = game.trim().toLowerCase();
    const qq = q.trim().toLowerCase();
    const minV = Math.max(0, parseInt(minViewers ?? "", 10) || 0);
    const minS = Math.max(0, parseInt(minSightings, 10) || 0);
    const list = data.streamers.filter(
      (s) =>
        (!onlyNew || !s.inCategories.includes(catId)) &&
        (!g || s.games.some((x) => x.toLowerCase().includes(g))) &&
        (!qq || s.login.includes(qq) || s.displayName.toLowerCase().includes(qq)) &&
        (s.avgViewers ?? s.maxViewers) >= minV &&
        s.sightings >= minS
    );
    const by = {
      viewers: (a, b) => (b.avgViewers ?? 0) - (a.avgViewers ?? 0) || b.maxViewers - a.maxViewers,
      peak: (a, b) => b.maxViewers - a.maxViewers || b.sightings - a.sightings,
      sightings: (a, b) => b.sightings - a.sightings || b.maxViewers - a.maxViewers,
      recent: (a, b) => String(b.lastSeen || "").localeCompare(String(a.lastSeen || "")),
      name: (a, b) => a.login.localeCompare(b.login),
    };
    return list.sort(by[sort] || by.viewers);
  }, [data, game, q, onlyNew, catId, minViewers, minSightings, sort]);

  const toggle = (l) =>
    setChecked((prev) => {
      const n = new Set(prev);
      if (n.has(l)) n.delete(l);
      else n.add(l);
      return n;
    });

  const addChecked = async () => {
    setBusy(true);
    try {
      const j = await api("/api/vc/admin/override", { categoryId: catId, logins: [...checked], status: "approved" });
      setNote(`Додано ${j.updated} у «${cat.title}»`);
      setChecked(new Set());
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const collectNow = async () => {
    setBusy(true);
    try {
      const j = await api("/api/vc/admin/collect-now", {});
      setNote(`Зібрано ${j.collected} каналів в ефірі`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <p className="vc-mono text-sm text-[#ff8a7a]">✕ {error}</p>;
  if (!data) return <p className="vc-mono text-sm text-[var(--vc-muted)]">ЗАВАНТАЖЕННЯ…</p>;

  const input =
    "vc-mono min-h-[44px] border border-[var(--vc-line)] bg-transparent px-3 text-sm text-[var(--vc-fg)] outline-none focus:border-[var(--vc-accent)]";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="m-0 max-w-[720px] text-sm text-[var(--vc-muted)]">
          Сервер щогодини записує українськомовні канали, що в ефірі, і рахує їхніх середніх глядачів. За
          замовчуванням показано канали від {data.minAvgViewers} глядачів у середньому, поріг можна змінити праворуч. Усього
          зібрано:{" "}
          <strong className="text-[var(--vc-fg)]">{data.streamers.length}</strong>.
          {data.collector.lastRun ? ` Останній збір: ${new Date(data.collector.lastRun).toLocaleString("uk-UA")}.` : ""}
          {!data.collector.enabled ? " Автозбір вимкнено." : ""} Позначте потрібних і додайте в категорію.
        </p>
        <button type="button" className={btn} disabled={busy} onClick={collectNow}>
          ЗІБРАТИ ЗАРАЗ
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <select value={catId} onChange={(e) => pickCategory(e.target.value)} className={`${input} bg-[var(--vc-bg)]`} aria-label="Категорія">
          {data.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
        <input value={game} onChange={(e) => setGame(e.target.value)} placeholder="гра, напр. Dota 2" className={input} aria-label="Фільтр за грою" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="нік" className={input} aria-label="Пошук за ніком" />
        <label className="vc-mono flex min-h-[44px] cursor-pointer items-center gap-2 px-2 text-xs text-[var(--vc-muted)]">
          <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} />
          ЛИШЕ ЩЕ НЕ В КАТЕГОРІЇ
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !checked.size}
          onClick={addChecked}
          className="vc-display min-h-[48px] cursor-pointer bg-[var(--vc-accent)] px-5 text-[13px] font-bold uppercase text-[var(--vc-bg)] disabled:opacity-40"
        >
          Додати {checked.size || ""} у «{cat?.title}»
        </button>
        <button type="button" className={btn} onClick={() => setChecked(new Set(filtered.slice(0, LIMIT).map((s) => s.login)))}>
          ПОЗНАЧИТИ ВСІХ НА ЕКРАНІ
        </button>
        <button type="button" className={btn} onClick={() => setChecked(new Set())}>
          ЗНЯТИ ПОЗНАЧКИ
        </button>
        <span className="vc-mono text-xs text-[var(--vc-muted)]">
          ЗНАЙДЕНО {filtered.length}
          {filtered.length > LIMIT ? `, ПОКАЗАНО ${LIMIT}` : ""}
        </span>
        {note && <span className="vc-mono text-xs text-[var(--vc-accent)]">● {note}</span>}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="vc-mono flex items-center gap-2 text-xs text-[var(--vc-muted)]">
            СОРТУВАТИ
            <select value={sort} onChange={(e) => setSort(e.target.value)} className={`${input} bg-[var(--vc-bg)]`}>
              <option value="viewers">за середніми глядачами</option>
              <option value="peak">за піком глядачів</option>
              <option value="sightings">за кількістю ефірів</option>
              <option value="recent">за останнім ефіром</option>
              <option value="name">за ніком</option>
            </select>
          </label>
          <label className="vc-mono flex items-center gap-2 text-xs text-[var(--vc-muted)]">
            СЕР. ГЛЯДАЧІВ ВІД
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minViewers ?? ""}
              onChange={(e) => setMinViewers(e.target.value)}
              placeholder="0"
              className={`${input} w-[90px]`}
            />
          </label>
          <label className="vc-mono flex items-center gap-2 text-xs text-[var(--vc-muted)]">
            ЕФІРІВ ВІД
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={minSightings}
              onChange={(e) => setMinSightings(e.target.value)}
              placeholder="0"
              className={`${input} w-[80px]`}
            />
          </label>
        </div>
      </div>

      <div className="border-t border-[var(--vc-line)]">
        {filtered.slice(0, LIMIT).map((s) => (
          <label
            key={s.login}
            className="grid cursor-pointer grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-[var(--vc-line)] py-2.5 sm:grid-cols-[24px_minmax(0,220px)_minmax(0,1fr)_auto]"
          >
            <input type="checkbox" checked={checked.has(s.login)} onChange={() => toggle(s.login)} />
            <span className="vc-display truncate text-sm font-bold uppercase">{s.displayName}</span>
            <span className="vc-mono col-span-2 truncate text-xs text-[var(--vc-muted)] sm:col-span-1">
              {s.games.slice(0, 4).join(" · ")}
            </span>
            <span className="vc-mono text-right text-xs text-[var(--vc-muted)]">
              СЕР. {(s.avgViewers ?? 0).toLocaleString("uk-UA")} · МАКС. {s.maxViewers.toLocaleString("uk-UA")} · {s.sightings} ЕФ.
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
