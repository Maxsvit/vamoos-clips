import { useEffect, useState } from "react";
import SiteHeader, { TwitchLoginButton } from "../../components/SiteHeader";
import { useCountdown } from "./vcData";

const PLATFORM_ICONS = {
  telegram: (
    <path d="M21.5 4.2 2.9 11.4c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.5-1.4ZM9.8 14.6l-.4 3.9-1.5-4.6L18 8l-8.2 6.6Z" />
  ),
  youtube: (
    <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15V9l5.8 3-5.8 3Z" />
  ),
  web: (
    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm6.9 6h-3a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8ZM12 4a14 14 0 0 1 1.9 4h-3.8A14 14 0 0 1 12 4ZM4.3 14a8.3 8.3 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4H4.3Zm.8 2h3a15.7 15.7 0 0 0 1.4 3.6A8 8 0 0 1 5.1 16Zm3-8h-3a8 8 0 0 1 4.4-3.6A15.7 15.7 0 0 0 8.1 8ZM12 20a14 14 0 0 1-1.9-4h3.8A14 14 0 0 1 12 20Zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4Zm.2 5.6a15.7 15.7 0 0 0 1.4-3.6h3a8 8 0 0 1-4.4 3.6Zm1.8-5.6a16.5 16.5 0 0 0 0-4h3.4a8.3 8.3 0 0 1 0 4h-3.4Z" />
  ),
};

const PARTNERS = [
  {
    name: "Шумний Твіч",
    href: "https://t.me/twitchshumua",
    where: "TELEGRAM",
    icon: "telegram",
    logo: "/partners/shumnyi.jpg",
    text: "Telegram-канал про найгучніші новини та події українського й світового Twitch.",
  },
  {
    name: "Vamoos Нарізки Твіча",
    href: "https://www.youtube.com/@vamoosnarizky",
    where: "YOUTUBE",
    icon: "youtube",
    logo: "/partners/vamoos.jpg",
    text: "Якісні нарізки найкращих моментів з усього українського Twitch на YouTube.",
  },
  {
    name: "Vyklav",
    href: "https://vyklav.com/",
    where: "VYKLAV.COM",
    icon: "web",
    logo: "/partners/vyklav.png",
    text: "Відео-агенція для стрімерів: ловимо вірусні моменти зі стрімів і робимо з них Shorts для TikTok, YouTube і Reels.",
  },
];

const PARTNERS_TEXT = "Разом із ними ми проводимо народне голосування й підтримуємо український Twitch.";

/** Партнери голосування: по центру, з посиланнями. */
export function VcPartners({ top = false }) {
  return (
    <section className={`${top ? "border-b" : "border-t"} border-[var(--vc-line)]`} aria-labelledby="vc-partners">
      <div className={`mx-auto flex max-w-[1320px] flex-col items-center gap-7 px-4 text-center sm:px-6 ${top ? "py-10" : "py-14"}`}>
        <h2 id="vc-partners" className="vc-display m-0 text-[clamp(28px,3.6vw,48px)] font-black uppercase leading-none tracking-[-0.03em]">
          Наші <span className="text-[var(--vc-accent)]">партнери</span>
        </h2>
        <p className="-mt-3 m-0 max-w-[560px] text-[15px] leading-relaxed text-[var(--vc-muted)]">{PARTNERS_TEXT}</p>
        <ul className="m-0 grid w-full max-w-[1180px] list-none grid-cols-1 gap-10 p-0 sm:grid-cols-3 sm:gap-0">
          {PARTNERS.map((p, i) => (
            <li key={p.href} className={`flex justify-center sm:px-6 lg:px-10 ${i ? "sm:border-l sm:border-[var(--vc-line)]" : ""}`}>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-3 text-[var(--vc-fg)] no-underline"
              >
                <img
                  src={p.logo}
                  alt=""
                  width="80"
                  height="80"
                  loading="lazy"
                  className="h-20 w-20 rounded-2xl border border-[var(--vc-line)] object-cover transition-colors group-hover:border-[var(--vc-accent)]"
                />
                <span className="vc-display text-[clamp(18px,2vw,26px)] font-black uppercase leading-tight tracking-[-0.02em] group-hover:text-[var(--vc-accent)]">
                  {p.name}
                </span>
                <span className="max-w-[340px] text-sm leading-relaxed text-[var(--vc-muted)]">{p.text}</span>
                <span className="vc-mono flex items-center gap-1.5 text-[11px] text-[var(--vc-muted)] group-hover:text-[var(--vc-fg)]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    {PLATFORM_ICONS[p.icon]}
                  </svg>
                  {p.where} ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Marquee({ items }) {
  const text = items.join(" ✦ ") + " ✦ ";
  return (
    <div
      className="overflow-hidden whitespace-nowrap bg-[var(--vc-accent)] py-2.5 text-[13px] font-bold tracking-[0.04em] text-[var(--vc-bg)] vc-display"
      aria-hidden="true"
    >
      <div className="vc-marquee-track">
        <span className="pr-0">{text.repeat(4)}</span>
        <span className="pr-0">{text.repeat(4)}</span>
      </div>
    </div>
  );
}

/** Шапка сайту з кнопкою входу (на сторінках Viewers Choice вона потрібна завжди). */
export function VcHeader({ isAdmin = false }) {
  return <SiteHeader isAdmin={isAdmin} showLogin />;
}

export { TwitchLoginButton };

export function Avatar({ src, label, className = "", imgClassName = "" }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span
        className={`vc-display flex items-center justify-center bg-[#1b1b19] font-black uppercase text-[#3a3a37] ${className}`}
        aria-hidden="true"
      >
        {String(label || "?").slice(0, 2)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
      className={`object-cover ${className} ${imgClassName}`}
    />
  );
}

export function VcState({ title, text, children }) {
  return (
    <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-4 py-24 sm:px-6">
      <h1 className="vc-display m-0 text-[clamp(32px,5vw,64px)] font-black uppercase leading-[0.95] tracking-[-0.03em]">
        {title}
      </h1>
      {text && <p className="m-0 max-w-[560px] text-[17px] text-[var(--vc-muted)]">{text}</p>}
      {children}
    </div>
  );
}

/** Плашка для адмінів, поки глядачі бачать лише «Скоро». */
export function SoonPreviewBanner() {
  return (
    <div className="vc-mono border-b border-[var(--vc-line)] bg-[#1d1a0a] px-4 py-3 text-center text-[13px] text-[#ffe28a]">
      ТЕСТ ДЛЯ АДМІНІВ: ГЛЯДАЧІ ЗАРАЗ БАЧАТЬ «СКОРО». ВАШІ ГОЛОСИ СПРАВЖНІ — ПЕРЕД СТАРТОМ ЇХ ТРЕБА ОЧИСТИТИ
    </div>
  );
}

/** Тизер «Скоро» для глядачів до старту голосування. */
export function VcSoon({ start = null }) {
  const cd = useCountdown(start);
  /* Щойно відлік дійшов до нуля — перезавантажуємо, і відкривається голосування. */
  useEffect(() => {
    if (cd?.done) {
      const t = setTimeout(() => window.location.reload(), 2500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [cd?.done]);
  const startLabel = start
    ? new Date(start).toLocaleString("uk-UA", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Kyiv" })
    : "";
  return (
    <div className="vc-root">
      <Marquee items={["VIEWERS CHOICE 2026", "СКОРО", "НАРОДНЕ ГОЛОСУВАННЯ ЗА СТРІМЕРІВ РОКУ", "СКОРО"]} />
      <VcHeader />
      <section className="mx-auto flex max-w-[1320px] flex-col gap-10 px-4 pb-20 pt-16 sm:px-6 sm:pt-20">
        <h1 className="vc-display m-0 text-[clamp(40px,8.6vw,124px)] font-black uppercase leading-[1.12] tracking-[-0.05em]">
          Viewers
          <br />
          <span className="text-[var(--vc-accent)]">Choice</span> 26
        </h1>
        <div className="flex flex-wrap items-end justify-between gap-8">
          <p className="m-0 max-w-[520px] text-lg leading-relaxed text-[#c9c9c5]">
            {startLabel
              ? `Голосування за найкращих стрімерів року стартує ${startLabel} за київським часом.`
              : "Голосування за найкращих стрімерів року стартує зовсім скоро."}{" "}
            Слідкуй за анонсами на стримі та в наших соцмережах.
          </p>
          {cd && !cd.done ? (
            <div className="flex flex-col gap-2.5" role="timer" aria-label="До старту голосування">
              <span className="vc-mono text-[11px] text-[var(--vc-accent)]">ДО СТАРТУ</span>
              <div className="flex border border-[var(--vc-line)]">
                {[
                  [cd.d, "ДНІВ"],
                  [cd.h, "ГОДИН"],
                  [cd.m, "ХВИЛИН"],
                  [cd.s, "СЕКУНД"],
                ].map(([v, l], i) => (
                  <div key={l} className={`px-3.5 py-2.5 sm:px-5 ${i ? "border-l border-[var(--vc-line)]" : ""}`}>
                    <div className="vc-display text-[clamp(26px,3.4vw,40px)] font-black leading-none tracking-[-0.03em]">
                      {String(v).padStart(2, "0")}
                    </div>
                    <div className="vc-mono mt-1.5 text-[10px] text-[var(--vc-muted)]">{l}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="vc-display flex min-h-[72px] items-center border border-[var(--vc-line)] px-7 text-[15px] font-bold uppercase">
              {cd?.done ? "Стартуємо…" : "Скоро"} <span className="ml-2 text-[var(--vc-accent)]">●</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
