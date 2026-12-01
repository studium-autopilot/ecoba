// Zur App wechseln (zur-app.js, eba-core.css Abschnitt 73): Fenster einmal je Gerät und Zeile auf dem Dashboard mit Laden und
// Teilen. Geprüft wird die reine Logik: wann das Fenster von selbst kommt, Teilen mit Rückfall auf die Zwischenablage, der
// Wortlaut (alle Wirtschafts-Studiengänge), der Block auf dem Dashboard und die Gestalt im CSS. Das Zeichnen selbst ist in
// Obsidian geprüft (docs/tests.md). Läuft ohne Obsidian: node --test tests/
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const VAULT = path.join(__dirname, "..", "Studium Autopilot");
const SKRIPTE = path.join(VAULT, "System", "Skripte");
const Z = require(path.join(SKRIPTE, "zur-app.js"));
const R = require(path.join(SKRIPTE, "rundgang.js"));
const lesen = (p) => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

// Zustand, in dem das Fenster kommen darf
const RUHIG = { gesehen: false, offen: false, rundgang: true, rundgangOffen: false, bereit: true, sichtbar: true, fenster: false,
  einrichtung: false, menue: false, seitenleiste: false, hinweis: false, tippt: false };

test("Von selbst: nur wenn nichts anderes dran ist und der Rundgang schon gesehen und zu ist", () => {
  assert.equal(Z.faellig(RUHIG), true);
  for (const [k, v] of [["gesehen", true], ["offen", true], ["rundgang", false], ["rundgangOffen", true], ["bereit", false],
    ["sichtbar", false], ["fenster", true], ["einrichtung", true], ["menue", true], ["seitenleiste", true], ["hinweis", true], ["tippt", true]]) {
    assert.equal(Z.faellig(Object.assign({}, RUHIG, { [k]: v })), false, k);
  }
  // Ohne Rundgang (kein Zustand) nie von selbst
  assert.equal(Z.faellig(null), false);
  // Eigene Merker, nicht die des Rundgangs
  assert.notEqual(Z.GESEHEN, R.GESEHEN);
  assert.notEqual(Z.GESEHEN, Z.AUS);
});

test("Teilen: Menü des Geräts; abgebrochen tut nichts; ohne Menü oder bei Fehler in die Zwischenablage", async () => {
  const geteilt = [];
  const kopiert = [];
  const clipboard = { writeText: async (t) => { kopiert.push(t); } };
  assert.equal(await Z.teilen({ share: async (d) => { geteilt.push(d); }, clipboard }), "geteilt");
  assert.deepEqual(geteilt, [{ title: "Studium Autopilot", text: Z.TEILEN_TEXT, url: Z.APP_STORE }]);
  assert.deepEqual(kopiert, []);

  const abbruch = Object.assign(new Error("abgebrochen"), { name: "AbortError" });
  assert.equal(await Z.teilen({ share: async () => { throw abbruch; }, clipboard }), "abgebrochen");
  assert.deepEqual(kopiert, []);

  assert.equal(await Z.teilen({ share: async () => { throw new Error("NotAllowedError"); }, clipboard }), "kopiert");
  assert.equal(await Z.teilen({ clipboard }), "kopiert");
  assert.deepEqual(kopiert, [Z.TEILEN_TEXT + " " + Z.APP_STORE, Z.TEILEN_TEXT + " " + Z.APP_STORE]);

  assert.equal(await Z.teilen({ clipboard: { writeText: async () => { throw new Error("nein"); } } }), "fehler");
  assert.equal(await Z.teilen(null), "fehler");
});

test("Wo es die App gibt: iPhone, iPad und Mac; Windows und Android bald; der Hinweis im Fenster je Gerät", () => {
  for (const t of [Z.FUER_ALLE, Z.TEILEN_TEXT]) assert.ok(t.includes("iPhone, iPad und Mac"), t);
  for (const t of [Z.BALD, Z.TEILEN_TEXT]) assert.ok(t.includes("Windows und Android") && t.includes("bald"), t);
  assert.equal(Z.geraetHinweis({ isIosApp: true, isMacOS: true, isMobile: true }), "", "iPhone und iPad: die App läuft hier");
  const mac = Z.geraetHinweis({ isDesktopApp: true, isMacOS: true });
  assert.ok(mac.includes("Mac") && mac.includes("Apple-Chip") && mac.includes("„Im App Store laden“"), mac);
  for (const p of [{ isDesktopApp: true, isWin: true }, { isAndroidApp: true, isMobile: true }, { isDesktopApp: true, isLinux: true }, null]) {
    const h = Z.geraetHinweis(p);
    assert.ok(h.includes("Windows und Android kommt die App bald") && h.includes("iPhone, iPad und Mac"), JSON.stringify(p));
  }
  for (const h of [mac, Z.geraetHinweis(null)]) assert.ok(!h.includes("**"), "reiner Text, kein Markdown");
});

test("Wortlaut: App Store, alle Wirtschafts-Studiengänge mit Bachelor, Master, Lehramt und Nebenfach", () => {
  assert.match(Z.APP_STORE, /^https:\/\/apps\.apple\.com\/de\/app\/[a-z-]+\/id6833452900$/);
  for (const w of ["kostenlos", "alle Wirtschafts-Studiengänge", "Bachelor", "Master", "Lehramt", "Nebenfach"]) {
    assert.ok(Z.TEILEN_TEXT.includes(w), w);
  }
  for (const w of ["Bachelor (EcoBA", "alle zehn Master", "Lehramt (B.Ed., M.Ed.)", "Nebenfach BWL oder VWL"]) assert.ok(Z.STUDIENGAENGE.includes(w), w);
  const code = lesen(path.join(SKRIPTE, "zur-app.js"));
  assert.ok(code.includes("alle 17"));
  assert.ok(code.includes("\"Im App Store laden\"") && code.includes("\"Teilen\""), "Knöpfe Laden und Teilen");
  assert.ok(code.includes("\"Aus Obsidian übernehmen\""), "Karteikarten mitnehmen, wie der Knopf in der App heißt");
});

test("Angaben an die App: Link in ihre Einrichtung mit Studiengang, Beginn, Variante, Vorname, Zielnote; nie Benutzername oder Passwort", () => {
  const teile = (l) => {
    const [vor, q] = l.split("?");
    return { vor, p: Object.fromEntries(q.split("&").map((x) => x.split("=").map(decodeURIComponent))) };
  };
  const voll = teile(Z.angabenLink({ studienbeginn: "2025-10-01", variante: "Business Administration", name: " Kim ", zielnote: 1.7, benutzer: "zxabc01" }));
  assert.equal(voll.vor, "studiumautopilot://einrichtung");
  assert.deepEqual(voll.p, { von: "obsidian", v: "1", studiengang: "ecoba-po2023", beginn: "WS 2025/26", variante: "ba", vorname: "Kim",
    zielnote: "1,7" });
  // Ohne Angaben nur der Studiengang; ungültige Werte fehlen
  assert.deepEqual(teile(Z.angabenLink(null)).p, { von: "obsidian", v: "1", studiengang: "ecoba-po2023" });
  const schlecht = teile(Z.angabenLink({ studienbeginn: "irgendwann", variante: "Jura", zielnote: "5,0", name: "" })).p;
  assert.deepEqual(Object.keys(schlecht), ["von", "v", "studiengang"]);
  for (const [v, app] of [["Economics", "economics"], ["Business Administration", "ba"], ["ohne Spezialisierung", "none"], ["offen", "open"]]) {
    assert.equal(teile(Z.angabenLink({ variante: v })).p.variante, app, v);
  }
  // Semester wie die App sie schreibt: Oktober bis März Winter, April bis September Sommer
  assert.equal(Z.semesterName("2026-04-01"), "SS 2026");
  assert.equal(Z.semesterName("2026-09-30"), "SS 2026");
  assert.equal(Z.semesterName("2026-10-01"), "WS 2026/27");
  assert.equal(Z.semesterName("2027-03-31"), "WS 2026/27");
  assert.equal(Z.semesterName("2099-12-01"), "WS 2099/00");
  assert.equal(Z.semesterName(""), "");
  // Der Text sagt, was die App holt, und nennt ihren Knopf; die App ruft die Aktion angaben-zur-app (ohne Befehl)
  for (const w of ["Studiengang", "Studienbeginn", "Variante", "Vorname", "Zielnote", "Uni-Login"]) assert.ok(Z.UEBERNAHME_TEXT.includes(w), w);
  assert.equal(Z.UMSTEIGEN, "Von Obsidian umsteigen");
  const code = lesen(path.join(SKRIPTE, "zur-app.js"));
  assert.match(code, /"angaben-zur-app": \{ ausfuehren:/);
  assert.ok(!/kennung"|uniZugang/.test(code), "kein Benutzername im Link");
});

test("Nur, was es in Obsidian nicht gibt: KI-Assistent, Unterlagen als Text, Karteikarten mit KI, Erinnerungen, Widgets; kurz auch auf dem Dashboard", () => {
  const was = Z.NUR_IN_DER_APP.map(([w]) => w.trim().replace(/[:,]$/, ""));
  assert.deepEqual(was, ["Schneller und flüssiger", "KI-Assistent", "Alle deine Unterlagen als Text", "Karteikarten mit KI in beide Richtungen",
    "Erinnerungen und Widgets", "Unterlagen in der Dateien-App", "Postfach"]);
  const ki = Z.NUR_IN_DER_APP[1][1];
  for (const w of ["Claude", "ChatGPT", "ohne eigenen Server"]) assert.ok(ki.includes(w), w);
  for (const w of ["KI-Assistent", "Unterlagen als Text", "Karteikarten mit KI", "Erinnerungen", "Widgets"]) assert.ok(Z.NUR_KURZ.includes(w), w);
  for (const [, t] of Z.NUR_IN_DER_APP) assert.ok(/[.]$/.test(t), `ganzer Satz: ${t}`);
  // Was die App genauso kann wie Obsidian, wird nicht vorgestellt
  const code = lesen(path.join(SKRIPTE, "zur-app.js"));
  assert.ok(!code.includes("wie hier"), "keine Liste dessen, was es auch hier gibt");
});
