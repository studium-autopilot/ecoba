// Zur App wechseln (seit 0.8.6): ruft dazu auf, zur App Studium Autopilot für iPhone, iPad und Mac zu wechseln (kostenlos im App
// Store, für alle Wirtschafts-Studiengänge der Uni Tübingen, nicht nur EcoBA; Windows und Android folgen, seit 0.8.7 gesagt). Vorgestellt wird nur, was es hier in Obsidian nicht gibt
// (NUR_IN_DER_APP), nicht, was die App genauso kann. Zwei Wege, beide mit **Im App Store laden** und **Teilen**:
//   - Fenster, einmal je Gerät von selbst (gerätelokal GESEHEN = FASSUNG, app.saveLocalStorage, geht mit keinem Sync mit),
//     gesetzt, sobald du es schließt; wieder über den Befehl **Zur App wechseln** (Aktion „zur-app“).
//     Es kommt nur, wenn nichts anderes dran ist (faellig): Der Rundgang ist gesehen und zu, kein Fenster offen (Update, Was ist
//     neu, Einrichtung), keine Einrichtung gleich fällig, kein Menü, keine aufgezogene Seitenleiste, kein Hinweis mit Knopf, keine
//     Tastatur. Den Zustand liefert der Rundgang (ctx.rundgang.zustand, rundgang.js); ohne ihn kommt das Fenster nicht von selbst.
//   - Zeile ```eba-zur-app``` oben auf dem Dashboard, bis du sie auf diesem Gerät mit **Ausblenden** wegnimmst (gerätelokal AUS).
// Teilen: das Teilen-Menü des Geräts (navigator.share, iPhone und iPad); fehlt es oder geht es nicht, kommt der Text mit Link in
// die Zwischenablage. Abbrechen im Menü tut nichts.
// Angaben an die App (Aktion „angaben-zur-app“, ohne Befehl): Die App holt sie selbst. Tippt man in ihrer Einrichtung auf
// **Von Obsidian umsteigen**, öffnet sie obsidian://studium-autopilot?aktion=angaben-zur-app, und dieses Skript öffnet sofort die
// App wieder über ihren Link studiumautopilot://einrichtung mit den Angaben der Einrichtung (angabenLink): Studiengang,
// Studienbeginn, Variante, Vorname, Zielnote. Niemand muss dafür in Obsidian zurück, und niemand richtet die App neu ein. Der Link
// bleibt auf dem Gerät (iOS gibt ihn von Obsidian an die App), kein Server sieht ihn. Der Uni-Login geht nie mit (weder Name
// noch Passwort), denn die Aktion kann jede App und jede Webseite auslösen, und iOS gibt den Link der App, die das Schema
// angemeldet hat.
// Stil: Zeile wie der Update-Hinweis (eba-core.css Abschnitt 46, .eba-uh), Fenster wie die anderen (.eba-modal); eigene Regeln in
// Abschnitt 73. Kein Node-API.
const FASSUNG = 1; // Inhalt des Fensters; eine höhere Zahl zeigt es auf jedem Gerät noch einmal
const GESEHEN = "eba-zur-app"; // gerätelokal: FASSUNG, sobald du das Fenster auf diesem Gerät geschlossen hast
const AUS = "eba-zur-app-aus"; // gerätelokal: "1", Zeile auf dem Dashboard ausgeblendet
const APP_STORE = "https://apps.apple.com/de/app/studium-autopilot/id6833452900";
const ERSTER_BLICK = 5000; // ms nach dem Laden frühestens (der Rundgang kommt ab 3 s und geht vor)
const WIEDER = 4000; // ms: so oft nachsehen, ob jetzt nichts anderes dran ist

const TITEL = "Wechsle jetzt zur App";
// Seit 01.12.2026 auch auf dem Mac (die iPad-App im Mac App Store, nur Mac mit Apple-Chip); Windows und Android folgen
const FUER_ALLE = "Studium Autopilot gibt es als App für iPhone, iPad und Mac, kostenlos und für alle Wirtschafts-Studiengänge der Uni "
  + "Tübingen.";
const BALD = "Für Windows und Android kommt sie bald.";
// Die Studiengänge der App (17, Stand 30.11.2026): drei Bachelor, zehn Master, Lehramt, Nebenfach
const STUDIENGAENGE = "Bachelor (EcoBA, International Economics, International Business Administration), alle zehn Master, "
  + "Lehramt (B.Ed., M.Ed.) und Nebenfach BWL oder VWL";
// Nur, was es hier in Obsidian nicht gibt oder was die App besser kann (Stand 30.11.2026; Quellen: App-Store-Text, die Doku der App
// und ihr Connector). Hier geht Claude nur mit eigenem Server und ohne den Text der Unterlagen, Karteikarten kennt er hier nicht,
// Widgets nur über Scriptable, das Postfach nur zum Lesen, Erinnerungen gibt es keine. Kurz halten: Das Fenster soll mit seinen
// Knöpfen ohne Scrollen auf einen PC-Bildschirm passen.
const NUR_IN_DER_APP = [
  ["Schneller und flüssiger: ", "eine echte App statt Obsidian mit Erweiterung."],
  ["KI-Assistent: ", "Claude oder ChatGPT kennen deine Fristen, Noten und deinen Lernplan, ohne eigenen Server."],
  ["Alle deine Unterlagen als Text: ", "Dein Assistent durchsucht und liest deine Folien und Skripte aus ILIAS."],
  ["Karteikarten mit KI in beide Richtungen: ", "Die KI sieht, wie du bei deinen Karten stehst, und schickt dir neue Stapel."],
  ["Erinnerungen und Widgets: ", "Fristen und Prüfungen auf dem Sperrbildschirm, ohne Scriptable."],
  ["Unterlagen in der Dateien-App, ", "mit einem Tipp in GoodNotes."],
  ["Postfach ", "zum Schreiben und Antworten, dazu die Mensa."],
];
// Kurz für die Zeile auf dem Dashboard
const NUR_KURZ = "Jetzt mit KI-Assistent ohne eigenen Server, deinen Unterlagen als Text für die KI, Karteikarten mit KI, Erinnerungen und "
  + "Widgets, schneller als hier.";
const TEILEN_TEXT = "Studium Autopilot gibt es jetzt als App für iPhone, iPad und Mac: kostenlos für alle Wirtschafts-Studiengänge der "
  + "Uni Tübingen, Bachelor, Master, Lehramt und Nebenfach. Mit KI-Assistent, Karteikarten, Erinnerungen und Widgets. Für Windows "
  + "und Android kommt sie bald.";
// Hinweis im Fenster je Gerät: p = Platform von Obsidian (isMacOS ist auch auf iPhone und iPad wahr) → Satz vor „Beim ersten
// Start …“ ("" auf iPhone und iPad, wo die App ohnehin läuft; rein, Tests)
const geraetHinweis = (p) => {
  const P = p || {};
  if (P.isIosApp) return "";
  if (P.isDesktopApp && P.isMacOS) return "Die App läuft auch auf diesem Mac, wenn er einen Apple-Chip hat: Klick auf „Im App Store laden“. ";
  return "Für Windows und Android kommt die App bald. Bis dahin gibt es sie für iPhone, iPad und Mac: Such dort im App Store nach „Studium Autopilot“. ";
};

// ---------- Angaben übernehmen: Link in die Einrichtung der App ----------
// Vertrag mit der App (v=1): studiumautopilot://einrichtung?von=obsidian&v=1&studiengang=…&beginn=…&variante=…&vorname=…
// &zielnote=…; jeder Wert außer von, v und studiengang nur, wenn er da und gültig ist. Die App prüft jeden selbst. Die App kennt
// noch kennung (Benutzername); den schickt das Plugin bewusst nicht (oben).
const APP_LINK = "studiumautopilot://einrichtung";
const EINSTELLUNGEN = "System/Einstellungen.md";
const UMSTEIGEN = "Von Obsidian umsteigen"; // Knopf in der Einrichtung der App
const UEBERNAHME_TEXT = "Die App holt sich dann Studiengang, Studienbeginn, Variante, Vorname und Zielnote von hier, du richtest "
  + "nichts neu ein und meldest dich nur noch mit deinem Uni-Login an.";
const STUDIENGANG = "ecoba-po2023"; // Kennung des Studiengangs in der App (B.Sc. EcoBA, PO 2023)
const VARIANTE_APP = { Economics: "economics", "Business Administration": "ba", "ohne Spezialisierung": "none", offen: "open" };
// Studienbeginn JJJJ-MM-TT (Beginn eines Semesters) → Name in der App: Oktober bis März „WS 2025/26“, April bis September „SS 2026“
const semesterName = (s) => {
  const m = /^(\d{4})-(\d{2})-\d{2}/.exec(String(s || ""));
  if (!m) return "";
  const j = Number(m[1]), mon = Number(m[2]);
  if (mon < 1 || mon > 12) return "";
  if (mon >= 4 && mon <= 9) return "SS " + j;
  const w = mon >= 10 ? j : j - 1;
  return "WS " + w + "/" + String((w + 1) % 100).padStart(2, "0");
};
// Zielnote 1,0 bis 4,0 mit Komma, wie die App sie liest; sonst ""
const zielnoteText = (s) => {
  const m = /^([1-4])(?:[.,](\d{1,2}))?$/.exec(String(s == null ? "" : s).trim());
  if (!m) return "";
  const n = Number(m[1] + "." + (m[2] || "0"));
  return n >= 1 && n <= 4 ? m[1] + "," + (m[2] || "0") : "";
};
// fm = Frontmatter von System/Einstellungen.md → Link (rein, Tests)
const angabenLink = (fm) => {
  const f = fm || {};
  const teile = [["von", "obsidian"], ["v", "1"], ["studiengang", STUDIENGANG]];
  const beginn = semesterName(f.studienbeginn);
  if (beginn) teile.push(["beginn", beginn]);
  const variante = VARIANTE_APP[String(f.variante || "").trim()];
  if (variante) teile.push(["variante", variante]);
  const vorname = String(f.name || "").trim().slice(0, 40);
  if (vorname) teile.push(["vorname", vorname]);
  const ziel = zielnoteText(f.zielnote);
  if (ziel) teile.push(["zielnote", ziel]);
  return APP_LINK + "?" + teile.map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&");
};

// Von selbst zeigen? z = Zustand wie ctx.rundgang.zustand() (rundgang.js), dazu gesehen (dieses Fenster auf diesem Gerät),
// offen (es ist gerade offen), rundgang (der Rundgang ist auf diesem Gerät gesehen) → true/false (rein, Tests)
const faellig = (z) => !!z && !z.gesehen && !z.offen && !!z.rundgang && !z.rundgangOffen && !!z.bereit && !!z.sichtbar && !z.fenster
  && !z.einrichtung && !z.menue && !z.seitenleiste && !z.hinweis && !z.tippt;

// Teilen über das Menü des Geräts, sonst in die Zwischenablage. nav = navigator → "geteilt", "abgebrochen", "kopiert" oder "fehler"
const teilen = async (nav) => {
  const daten = { title: "Studium Autopilot", text: TEILEN_TEXT, url: APP_STORE };
  if (nav && typeof nav.share === "function") {
    try { await nav.share(daten); return "geteilt"; } catch (e) { if (e && e.name === "AbortError") return "abgebrochen"; }
  }
  try { await nav.clipboard.writeText(TEILEN_TEXT + " " + APP_STORE); return "kopiert"; } catch (e) { return "fehler"; }
};

module.exports = function (ctx) {
  const app = window.app;
  const obs = ctx.obsidian || {};
  const Modal = obs.Modal;
  const P = () => obs.Platform || {};
  const mitApp = () => !!P().isIosApp; // hier mit Obsidian auf iPhone oder iPad: die Übernahme geht auf diesem Gerät
  let fenster = null; // das offene Fenster
  let an = true; // nach dem Abmelden false
  let uhr = null; // Intervall, solange das Fenster auf diesem Gerät noch nicht gesehen ist
  let griff = null; // Codeblock eba-zur-app

  const lokal = (k, v) => {
    if (v === undefined) { try { return app.loadLocalStorage(k); } catch (e) { return null; } }
    try { app.saveLocalStorage(k, v); } catch (e) { /* egal */ }
    return v;
  };
  const gesehen = () => Number(lokal(GESEHEN)) >= FASSUNG;
  const ausgeblendet = () => lokal(AUS) === "1";

  const teilenTippen = async () => {
    const r = await teilen(typeof navigator === "undefined" ? null : navigator);
    if (r === "kopiert") ctx.hinweis("Link kopiert. Füge ihn in einen Chat ein.");
    else if (r === "fehler") ctx.hinweis("Teilen hat nicht geklappt.");
  };
  // Link mit den Angaben dieses Tresors
  const link = () => {
    const f = app.vault.getAbstractFileByPath(EINSTELLUNGEN);
    let fm = null;
    try { fm = (f && app.metadataCache.getFileCache(f) || {}).frontmatter || null; } catch (e) { fm = null; }
    return angabenLink(fm);
  };
  // Knöpfe Laden und Teilen. Laden öffnet den App Store (iPhone, iPad) bzw. seine Seite im Browser. cls = Klassen beider Knöpfe,
  // laden = zusätzliche des Hauptknopfs
  const knoepfe = (box, cls, laden) => {
    box.createEl("button", { cls: (cls + " " + laden).trim(), text: "Im App Store laden", attr: { type: "button" } })
      .addEventListener("click", () => { window.open(APP_STORE); });
    box.createEl("button", { cls, text: "Teilen", attr: { type: "button" } })
      .addEventListener("click", () => { teilenTippen().catch((e) => console.error("zur-app: teilen", e)); });
  };

  class Fenster extends (Modal || class {}) {
    constructor() { super(app); }
    onOpen() {
      this.modalEl.addClass("eba-modal", "eba-modal-zur-app");
      this.titleEl.setText(TITEL);
      const c = this.contentEl;
      const fuer = c.createEl("p", { cls: "eba-modal-text" });
      fuer.appendText(FUER_ALLE + " Nicht mehr nur EcoBA, sondern alle 17: ");
      fuer.createEl("b", { text: STUDIENGAENGE });
      fuer.appendText(". Neu in der App:");
      const nur = c.createEl("ul", { cls: "eba-modal-schritte eba-za-nur" });
      for (const [was, wie] of NUR_IN_DER_APP) { const li = nur.createEl("li"); li.createEl("b", { text: was }); li.appendText(wie); }
      const mit = c.createEl("p", { cls: "eba-modal-hinweis" });
      mit.appendText(geraetHinweis(P()));
      mit.appendText("Beim ersten Start tippst du in der App auf ");
      mit.createEl("b", { text: UMSTEIGEN });
      mit.appendText(mitApp() ? ": " + UEBERNAHME_TEXT + " "
        : " (auf dem iPhone oder iPad mit Obsidian): " + UEBERNAHME_TEXT + " ");
      mit.appendText("Deine Karteikarten holst du in der App unter Karteikarten mit ");
      mit.createEl("b", { text: "Aus Obsidian übernehmen" });
      mit.appendText(". Studieren deine Freunde auch Wirtschaft in Tübingen? Schick ihnen den Link.");
      knoepfe(c.createDiv({ cls: "modal-button-container" }), "", "mod-cta");
    }
    onClose() {
      this.contentEl.empty();
      lokal(GESEHEN, String(FASSUNG));
      fenster = null;
      if (uhr !== null) { ctx.stopp(uhr); uhr = null; }
    }
  }

  const zeigen = () => {
    if (!Modal || fenster) return false;
    fenster = new Fenster();
    fenster.open();
    return true;
  };

  // ---------- Von selbst, einmal je Gerät ----------
  const zustand = () => {
    const r = ctx.rundgang;
    if (!r || typeof r.zustand !== "function") return null;
    const z = r.zustand();
    return Object.assign({}, z, { rundgang: !!z.gesehen, rundgangOffen: !!z.offen, gesehen: gesehen(), offen: !!fenster });
  };
  const pruefen = () => {
    if (!an || fenster) return;
    if (gesehen()) { if (uhr !== null) ctx.stopp(uhr); uhr = null; return; }
    if (faellig(zustand())) zeigen();
  };

  // ---------- Zeile oben auf dem Dashboard (```eba-zur-app```) ----------
  const zeichnen = (el) => {
    el.empty();
    const aus = ausgeblendet();
    el.toggleClass("eba-za-aus", aus);
    if (aus) return;
    const z = el.createDiv({ cls: "eba-uh eba-za", attr: { role: "status" } });
    const sym = z.createSpan({ cls: "eba-uh-symbol", attr: { "aria-hidden": "true" } });
    if (obs.setIcon) obs.setIcon(sym, "smartphone");
    const t = z.createSpan({ cls: "eba-uh-text eba-za-text" });
    t.createEl("b", { text: TITEL + "." });
    t.createSpan({ text: FUER_ALLE.replace(/\.$/, ": Bachelor, Master, Lehramt und Nebenfach.") + " " + BALD });
    t.createSpan({ text: NUR_KURZ });
    t.createSpan({ text: "In der App tippst du auf „" + UMSTEIGEN + "“ und richtest nichts neu ein." });
    const k = z.createSpan({ cls: "eba-uh-knoepfe" });
    knoepfe(k, "eba-vb-knopf eba-uh-knopf", "cta");
    k.createEl("button", { cls: "eba-vb-knopf leise eba-uh-knopf", text: "Ausblenden", attr: { type: "button" } })
      .addEventListener("click", () => { lokal(AUS, "1"); if (griff) griff.neu(); });
  };

  ctx.zurApp = { zeigen, zustand, pruefen };

  return {
    registrieren() {
      an = true;
      ctx.aufraeumen(() => { an = false; if (fenster) { try { fenster.close(); } catch (e) { /* schon zu */ } } });
      griff = ctx.codeblock("eba-zur-app", (quelle, el) => {
        try { zeichnen(el); } catch (e) { console.error("eba-zur-app", e); el.empty(); el.addClass("eba-za-aus"); }
      });
      if (!gesehen()) {
        ctx.zeit(pruefen, ERSTER_BLICK);
        uhr = ctx.intervall(pruefen, WIEDER);
      }
    },
    aktionen: {
      "zur-app": {
        titel: "Zur App wechseln",
        ausfuehren: async () => { if (!zeigen() && !fenster) ctx.hinweis("Das Fenster lässt sich gerade nicht zeigen."); },
      },
      // Von der App gerufen (Von Obsidian umsteigen): gleich zurück in ihre Einrichtung, mit den Angaben. Ohne Befehl.
      "angaben-zur-app": { ausfuehren: async () => { window.open(link()); } },
    },
  };
};
module.exports.FASSUNG = FASSUNG;
module.exports.GESEHEN = GESEHEN;
module.exports.AUS = AUS;
module.exports.APP_STORE = APP_STORE;
module.exports.TITEL = TITEL;
module.exports.TEILEN_TEXT = TEILEN_TEXT;
module.exports.FUER_ALLE = FUER_ALLE;
module.exports.BALD = BALD;
module.exports.geraetHinweis = geraetHinweis;
module.exports.STUDIENGAENGE = STUDIENGAENGE;
module.exports.NUR_IN_DER_APP = NUR_IN_DER_APP;
module.exports.NUR_KURZ = NUR_KURZ;
module.exports.UMSTEIGEN = UMSTEIGEN;
module.exports.UEBERNAHME_TEXT = UEBERNAHME_TEXT;
module.exports.angabenLink = angabenLink;
module.exports.semesterName = semesterName;
module.exports.faellig = faellig;
module.exports.teilen = teilen;
