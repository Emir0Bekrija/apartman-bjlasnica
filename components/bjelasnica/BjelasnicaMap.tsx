"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { colors, gradeOf, readElevations, type Grade, type Resort, type Trail } from "./geography";
import type { SceneHandle } from "./scene";
import styles from "./map.module.css";

const labels = {
  en: {
    map: "Interactive ski map", pistes: "Pistes", lifts: "Lifts", snow: "Snow",
    all: "All", novice: "Novice", easy: "Easy", intermediate: "Intermediate",
    advanced: "Advanced", unknown: "Unrated", unnamed: "Unnamed piste",
    loading: "Loading the mountain…", flat: "Static view · piste list available",
    error: "The piste data could not be loaded.", select: "Pick a piste to see its length and elevation.",
    length: "Length", start: "Start", end: "End", drop: "Descent", data: "Mapped piste · estimated measurements",
    drag: "Drag to orbit · Select a piste", mapKeys: "Arrow keys to rotate, plus and minus to zoom, Home to reset.",
    zoomIn: "Zoom in", zoomOut: "Zoom out", home: "Reset view", pause: "Pause animation", play: "Play animation",
    clear: "Clear selection", summit: "Summit", empty: "No mapped pistes in this category.", forest: "Elevation model",
    today: "Trail and lift operating status may differ. Check with the resort.",
  },
  bs: {
    map: "Interaktivna ski mapa", pistes: "Staze", lifts: "Žičare", snow: "Snijeg",
    all: "Sve", novice: "Početnička", easy: "Laka", intermediate: "Srednja",
    advanced: "Teška", unknown: "Bez ocjene", unnamed: "Staza bez naziva",
    loading: "Učitavanje planine…", flat: "Statični prikaz · lista staza je dostupna",
    error: "Podaci o stazama se nisu mogli učitati.", select: "Izaberite stazu za prikaz dužine i nadmorske visine.",
    length: "Dužina", start: "Početak", end: "Kraj", drop: "Spust", data: "Mapirana staza · procijenjene mjere",
    drag: "Povucite za rotaciju · Izaberite stazu", mapKeys: "Strelice za rotaciju, plus i minus za uvećanje, Home za početni prikaz.",
    zoomIn: "Uvećaj", zoomOut: "Umanji", home: "Početni prikaz", pause: "Pauziraj animaciju", play: "Pokreni animaciju",
    clear: "Poništi izbor", summit: "Vrh", empty: "Nema mapiranih staza u ovoj kategoriji.", forest: "Model reljefa",
    today: "Za aktuelni status staza i žičara provjerite informacije skijališta.",
  },
  de: {
    map: "Interaktive Skikarte", pistes: "Pisten", lifts: "Lifte", snow: "Schnee",
    all: "Alle", novice: "Anfänger", easy: "Leicht", intermediate: "Mittel",
    advanced: "Schwer", unknown: "Ohne Einstufung", unnamed: "Unbenannte Piste",
    loading: "Der Berg wird geladen…", flat: "Statische Ansicht · Pistenliste verfügbar",
    error: "Die Pistendaten konnten nicht geladen werden.", select: "Wählen Sie eine Piste für Länge und Höhenangaben.",
    length: "Länge", start: "Start", end: "Ziel", drop: "Höhenunterschied", data: "Kartierte Piste · geschätzte Werte",
    drag: "Ziehen zum Drehen · Piste auswählen", mapKeys: "Pfeiltasten zum Drehen, Plus und Minus zum Zoomen, Pos1 zum Zurücksetzen.",
    zoomIn: "Vergrößern", zoomOut: "Verkleinern", home: "Ansicht zurücksetzen", pause: "Animation pausieren", play: "Animation starten",
    clear: "Auswahl aufheben", summit: "Gipfel", empty: "Keine kartierten Pisten in dieser Kategorie.", forest: "Höhenmodell",
    today: "Aktuelle Öffnungszeiten der Pisten und Lifte erfahren Sie beim Skigebiet.",
  },
  ar: {
    map: "خريطة تزلج تفاعلية", pistes: "المسارات", lifts: "المصاعد", snow: "الثلج",
    all: "الكل", novice: "للمبتدئين", easy: "سهل", intermediate: "متوسط",
    advanced: "صعب", unknown: "غير مصنّف", unnamed: "مسار بلا اسم",
    loading: "جارٍ تحميل الجبل…", flat: "عرض ثابت · قائمة المسارات متاحة",
    error: "تعذّر تحميل بيانات المسارات.", select: "اختر مسارًا لعرض طوله وارتفاعه.",
    length: "الطول", start: "البداية", end: "النهاية", drop: "فرق الارتفاع", data: "مسار مرسوم على الخريطة · قياسات تقديرية",
    drag: "اسحب للتدوير · اختر مسارًا", mapKeys: "استخدم الأسهم للتدوير، وزري الزائد والناقص للتكبير، وزر Home لإعادة الضبط.",
    zoomIn: "تكبير", zoomOut: "تصغير", home: "إعادة ضبط العرض", pause: "إيقاف الحركة مؤقتًا", play: "تشغيل الحركة",
    clear: "إلغاء الاختيار", summit: "القمة", empty: "لا توجد مسارات مرسومة في هذه الفئة.", forest: "نموذج الارتفاع",
    today: "تحقّق من المنتجع لمعرفة حالة تشغيل المسارات والمصاعد.",
  },
};
export type MapLocale = keyof typeof labels;
type MapProps = {
  locale?: MapLocale;
  apartment?: { lat: number; lng: number };
  apartmentLabel?: string;
  assetPath?: string;
};
const grades: Grade[] = ["novice", "easy", "intermediate", "advanced", "unknown"];
const collator = new Intl.Collator("bs", { numeric: true });
// Fixed separators instead of Intl.NumberFormat: browsers ship trimmed locale
// data (e.g. no "bs"), so server and client output would differ on hydration.
const groupSep: Record<MapLocale, string> = { en: ",", bs: ".", de: ".", ar: "," };

export function BjelasnicaMap({ locale = "en", apartment, apartmentLabel,
  assetPath = "/bjelasnica" }: MapProps) {
  const t = labels[locale];
  const keysId = useId();
  const shell = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const summit = useRef<HTMLSpanElement>(null);
  const village = useRef<HTMLSpanElement>(null);
  const stay = useRef<HTMLSpanElement>(null);
  const scene = useRef<SceneHandle | null>(null);
  const [resort, setResort] = useState<Resort | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "flat" | "error">("loading");
  const [active, setActive] = useState<number | null>(null);
  const [filter, setFilter] = useState<Grade | "all">("all");
  const [pistes, setPistes] = useState(true);
  const [lifts, setLifts] = useState(true);
  const [snow, setSnow] = useState(false);
  const [paused, setPaused] = useState(false);
  const lat = apartment?.lat;
  const lng = apartment?.lng;
  const combined = lat !== undefined && lng !== undefined && Math.hypot((lat - 43.7165014) * 111132,
    (lng - 18.2867335) * 80500) < 35;

  useEffect(() => {
    if (!shell.current || !host.current) return;
    const abort = new AbortController();
    const element = host.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      setPaused(motion.matches);
      scene.current?.play(!motion.matches);
    };
    motion.addEventListener("change", onMotion);
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let data: Resort;
      try {
        const response = await fetch(`${assetPath}/resort.json`, { signal: abort.signal });
        if (!response.ok) throw new Error("Map data unavailable");
        data = await response.json() as Resort;
        if (abort.signal.aborted) return;
        setResort(data);
      } catch {
        if (!abort.signal.aborted) setStatus("error");
        return;
      }
      try {
        const [module, response] = await Promise.all([
          import("./scene"),
          fetch(`${assetPath}/terrain.bin`, { signal: abort.signal }),
        ]);
        if (!response.ok) throw new Error("Elevation data unavailable");
        const elevations = readElevations(await response.arrayBuffer(), data);
        if (abort.signal.aborted) return;
        onMotion();
        scene.current = module.createScene(element, data, elevations, {
          summit: summit.current, village: combined ? null : village.current, apartment: stay.current,
        }, {
          apartment: lat !== undefined && lng !== undefined ? { lat, lng } : undefined,
          reducedMotion: motion.matches,
          selectTrail(id) { setActive(id); setFilter("all"); scene.current?.select(id, false); },
          onContextLost() {
            scene.current?.destroy();
            scene.current = null;
            setStatus("flat");
          },
        });
        setStatus("ready");
      } catch {
        if (!abort.signal.aborted) setStatus("flat");
      }
    }, { rootMargin: "320px" });
    observer.observe(shell.current);
    return () => {
      abort.abort();
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      scene.current?.destroy();
      scene.current = null;
    };
  }, [assetPath, combined, lat, lng]);

  const selected = resort?.trails.find(trail => trail.id === active);
  const trails = (resort?.trails ?? []).filter(trail => filter === "all" || gradeOf(trail.grade) === filter)
    .sort((a, b) => Number(!a.name) - Number(!b.name) || collator.compare(a.ref ?? "99", b.ref ?? "99")
      || collator.compare(a.name ?? "", b.name ?? "") || b.length - a.length);
  const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, groupSep[locale]);
  const meters = (m: number) => `${num(m)} m`;
  const title = (trail: Trail) => trail.name || t.unnamed;

  function pick(id: number | null) {
    setActive(id);
    if (id !== null && !pistes) {
      setPistes(true);
      scene.current?.trails(true);
    }
    scene.current?.select(id, true);
    if (id === null) scene.current?.reset();
  }

  function onStageKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || !scene.current) return;
    if (event.key === "+" || event.key === "=") scene.current.zoom(1.24);
    else if (event.key === "-") scene.current.zoom(1 / 1.24);
    else if (event.key === "ArrowLeft") scene.current.orbit(0.16);
    else if (event.key === "ArrowRight") scene.current.orbit(-0.16);
    else if (event.key === "ArrowUp") scene.current.orbit(0, -0.10);
    else if (event.key === "ArrowDown") scene.current.orbit(0, 0.10);
    else if (event.key === "Home") pick(null);
    else return;
    event.preventDefault();
  }

  return (
    <div ref={shell} className={styles.shell} dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className={styles.map}>
        <div className={styles.stage} data-state={status} tabIndex={status === "ready" ? 0 : undefined}
          style={{ "--map-preview": `url("${assetPath}/preview.webp")` } as CSSProperties}
          role="region" aria-label={t.map} aria-describedby={status === "ready" ? keysId : undefined} onKeyDown={onStageKey}>
          <span id={keysId} className={styles.srOnly}>{t.mapKeys}</span>
          <div ref={host} className={styles.canvas} />
          <span ref={summit} className={`${styles.marker} ${styles.summit}`}>
            {t.summit} <b>{meters(resort?.summit.elevation ?? 2067)}</b>
          </span>
          {!combined && <span ref={village} className={styles.marker}>Babin Do</span>}
          {apartmentLabel && <span ref={stay} className={`${styles.marker} ${styles.stay}`}>
            {apartmentLabel}{combined && <small>Babin Do</small>}
          </span>}
          <div className={styles.stageTop}>
            <span className={styles.mapTitle}>{t.map}</span>
            <div className={styles.toggles}>
              <button type="button" disabled={status !== "ready"} aria-pressed={pistes} onClick={() => {
                setPistes(!pistes); scene.current?.trails(!pistes);
              }}>{t.pistes}</button>
              <button type="button" disabled={status !== "ready"} aria-pressed={lifts} onClick={() => {
                setLifts(!lifts); scene.current?.lifts(!lifts);
              }}>{t.lifts}</button>
              <button type="button" disabled={status !== "ready"} aria-pressed={snow} onClick={() => {
                setSnow(!snow); scene.current?.snow(!snow);
              }}>{t.snow}</button>
            </div>
          </div>
          {status === "ready" ? <>
            <div className={styles.controls}>
              <button type="button" aria-label={t.zoomIn} title={t.zoomIn} onClick={() => scene.current?.zoom(1.24)}>+</button>
              <button type="button" aria-label={t.zoomOut} title={t.zoomOut} onClick={() => scene.current?.zoom(1 / 1.24)}>−</button>
              <button type="button" aria-label={t.home} title={t.home} onClick={() => pick(null)}>⌂</button>
              <button type="button" aria-label={paused ? t.play : t.pause} title={paused ? t.play : t.pause} onClick={() => {
                scene.current?.play(paused); setPaused(!paused);
              }}>{paused ? "▷" : "Ⅱ"}</button>
            </div>
            <div className={styles.hint}>{t.drag}</div>
          </> : <span className={styles.hint} role="status">{t[status]}</span>}
        </div>
        <div className={styles.credits}>
          <span>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://registry.opendata.aws/copernicus-dem/">Copernicus GLO-30</a></span>
          <a href={`${assetPath}/sources.txt`}>{t.forest}</a>
        </div>
      </div>
      <aside className={styles.sidebar} aria-label={t.pistes}>
        <header className={styles.sidebarHead}>
          <h3>{t.pistes}</h3>
          {resort && <span>{num(resort.trails.length)}</span>}
        </header>
        <div className={styles.filters} aria-label={t.pistes}>
          {(["all", ...grades] as const).map(grade => <button key={grade} type="button"
            disabled={!resort} aria-pressed={filter === grade} onClick={() => setFilter(grade)}>
            {grade !== "all" && <i style={{ background: colors[grade] }} />}{t[grade]}
          </button>)}
        </div>
        {selected ? <div className={styles.selected} aria-live="polite">
          <div className={styles.selectedHeading}>
            <div><bdi>{title(selected)}</bdi><small>{t[gradeOf(selected.grade)]} · {t.data}</small></div>
            <button type="button" title={t.clear} aria-label={t.clear} onClick={() => pick(null)}>×</button>
          </div>
          <dl>
            {([[t.length, selected.length], [t.start, selected.top], [t.end, selected.bottom], [t.drop, selected.top - selected.bottom]] as const)
              .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{meters(value)}</dd></div>)}
          </dl>
        </div> : <p className={styles.prompt}>{t.select}</p>}
        <ul className={styles.list}>
          {trails.map(trail => <li key={trail.id}>
            <button type="button" aria-pressed={trail.id === active} onClick={() => pick(trail.id === active ? null : trail.id)}>
              <i style={{ background: colors[gradeOf(trail.grade)] }} />
              <bdi>{title(trail)}{trail.ref && <small> {trail.ref}</small>}</bdi>
              <span>{meters(trail.length)}</span>
            </button>
          </li>)}
        </ul>
        {resort && !trails.length && <p className={styles.prompt}>{t.empty}</p>}
        <p className={styles.note}>{t.today}</p>
      </aside>
    </div>
  );
}
