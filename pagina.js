// Openbare pagina in de vorm van de familie-app.
// De functies op de regels "@app" haalt bouw.py letterlijk uit de app (src/app/app.js.txt), zodat vorm en gedrag gelijk blijven.
// Al het andere staat hier: gegevens uit data.js, geen inlog, geen invoer, en van levenden alleen de naam.

// Eindigt op .txt, zodat Wrangler dit als tekst meestuurt en niet als code van de server.
const zoek = (kiezer) => document.querySelector(kiezer);
const MERK = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (tekst) => String(tekst ?? "").replace(/[&<>"']/g, (teken) => MERK[teken]);
const plat = (tekst) => String(tekst ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hoofd = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
const LAND = [
  [1756, "De Zevenjarige Oorlog begint."],
  [1795, "De Franse tijd begint in Nederland."],
  [1811, "In Nederland wordt de burgerlijke stand ingevoerd."],
  [1813, "De Franse tijd in Nederland is voorbij."],
  [1817, "De Militiewet: jongens loten voor de dienstplicht."],
  [1845, "De aardappelziekte breekt uit. Er volgen hongerjaren."],
  [1852, "De Haarlemmermeer is drooggemalen."],
  [1866, "Cholera-epidemie in Nederland."],
  [1898, "De persoonlijke dienstplicht komt. Een vervanger inhuren kan niet meer."],
  [1914, "De Eerste Wereldoorlog begint. Nederland blijft neutraal, het leger wordt opgeroepen."],
  [1916, "Watersnood rond de Zuiderzee."],
  [1932, "De Afsluitdijk sluit de Zuiderzee af."],
  [1940, "De Tweede Wereldoorlog komt naar Nederland."],
  [1942, "De Noordoostpolder valt droog."],
  [1944, "De Hongerwinter begint in het westen."],
  [1945, "Nederland is bevrijd."],
  [1953, "Watersnoodramp in Zeeland, Zuid-Holland en Noord-Brabant."],
];
const KLEUREN = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--k${n})`); // licht en donker staan in stijl.css
const GRIJS = "var(--k0)";
const VERWANT = ["", "", "groot", "overgroot", "betovergroot", "oud", "oudgroot", "oudovergroot", "oudbetovergroot", "stam", "stamgroot", "stamovergroot", "stambetovergroot"];
const ONBEKEND = 40; // zo ver loopt een balk door als het andere jaartal onbekend is
const stand = { laatst: {}, jaar: {}, zoom: 1, plaats: null, zoek: "", heel: {}, uitgeklapt: {} };
const link = (kant, pad, tekst, klas = "lnk") => `<a class="${klas}" href="#/${kant.id}/${pad}">${tekst}</a>`;
const voornaam = (p) => esc(p.naam.split(" ")[0]);
const naam1 = (p) => (p.roepnaam ? esc(p.roepnaam) : voornaam(p)); // zo noemen we iemand in een zin
const jaren = (p) => {
  if (p.levend) return "";
  if (!p.geboortejaar && !p.sterfjaar) return "jaren onbekend";
  return `${p.geboortejaar ?? "?"}–${p.sterfjaar ?? "?"}`;
};
const metRoepnaam = (p) => [p.roepnaam, jaren(p)].filter(Boolean).join(", ");
const opJaar = (a, b) => (a.geboortejaar ?? a.sterfjaar ?? 9999) - (b.geboortejaar ?? b.sterfjaar ?? 9999);
const regel = (kant, p, extra = metRoepnaam(p)) => `<a class="li" href="#/${kant.id}/kaart/${esc(p.id)}"><span><b>${esc(p.naam)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</span></a>`;
const partners = (p) => [...new Set(p.kinderen.map((k) => (k.va === p ? k.mo : k.va)).filter(Boolean))];
function verwant(kant, p) {
  if (p.stap === null) return "";
  const kindVan = (q) => {
    const ouders = [q.va, q.mo].filter(Boolean).map((o) => o.naam);
    return ouders.length ? `${{ m: "Zoon", v: "Dochter" }[q.geslacht] ?? "Kind"} van ${opsomming(ouders)}` : "";
  };
  const stap = p.stap - kant.spil.stap;
  if (stap <= 0) return kindVan(p);
  const soort = { m: "vader", v: "moeder" }[p.geslacht];
  const woord = soort && VERWANT[stap] !== undefined ? VERWANT[stap] + soort : "voorouder";
  return `${hoofd(woord)} van ${kant.spil.naam}`;
}
/** Haalt "waarschijnlijk gedoopt 3 mei 1791 (volgens een index)" uit elkaar. */
function datum(tekst) {
  if (!tekst) return null;
  const index = tekst.endsWith(" (volgens een index)");
  const [, twijfel = "", wat = "", rest, erbij, op] = tekst.replace(" (volgens een index)", "")
    .match(/^(mogelijk |waarschijnlijk )?(gedoopt |begraven )?(.+?)(?:, (gedoopt|begraven|aangifte) (.+))?$/);
  const jaren = rest.match(/^rond (\d{4})–(\d{4})$/);
  const wanneer = jaren ? `tussen ${jaren[1]} en ${jaren[2]}` : /^\d{1,2} /.test(rest) ? `op ${rest}` : /^(rond|vóór|na) /.test(rest) ? rest : `in ${rest}`;
  return { index, twijfel, wat: wat.trim(), wanneer, erbij: erbij && { wat: erbij, op }, dag: /^\d{1,2} \S+ \d{4}$/.test(rest) ? rest : null };
}
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const getal = (dag) => { const [d, m, j] = dag.split(" "); return Number(j) * 10000 + MAANDEN.indexOf(m) * 100 + Number(d); };
const opsomming = (delen) => (delen.length > 1 ? `${delen.slice(0, -1).join(", ")} en ${delen.at(-1)}` : delen.join(""));
const waar = (plaats) => {
  if (!plaats) return "";
  const naam = plaats.replace(/ \((aanname|lezing waarschijnlijk)\)$/, "");
  return `${naam === plaats ? "" : " waarschijnlijk"} ${naam === "Urk" ? "op" : "in"} ${esc(naam)}`;
};
/** Vertelt iemands leven in een paar zinnen, met alleen wat er in de gegevens staat. */
function levensverhaal(kant, p) {
  const man = p.geslacht !== "v";
  const [hij, zijn, ouder] = man ? ["hij", "zijn", "vader"] : ["zij", "haar", "moeder"];
  const Hij = hoofd(hij);
  const wie = (q) => link(kant, `kaart/${esc(q.id)}`, naam1(q));
  const geb = datum(p.geboren);
  const ovl = datum(p.overleden);
  const zinnen = [];
  const voluit = voornaam(p) + (p.roepnaam ? ` (${esc(p.roepnaam)})` : "");
  const ouders = [p.va, p.mo].filter(Boolean);
  if (geb || p.geboorteplaats) {
    const doop = geb?.erbij ? ` en op ${esc(geb.erbij.op)} gedoopt` : "";
    zinnen.push(`${voluit} werd ${geb ? geb.twijfel + esc(geb.wanneer) : ""}${waar(p.geboorteplaats)} ${geb?.wat || "geboren"}${doop}.`);
  } else if (ovl || p.overlijdensplaats) zinnen.push(`Wanneer ${voluit} werd geboren, weten we niet.`);
  else zinnen.push(`Van ${voluit} weten we niet wanneer ${hij} leefde.`);
  // eerst alles over deze persoon zelf, dan pas anderen: zo is altijd duidelijk wie "hij" of "zij" is
  if (p.beroep) {
    const gewoon = /^[a-zë ]+(, [a-zë ]+)*$/.test(p.beroep) && !/later|mogelijk/.test(p.beroep);
    zinnen.push(gewoon ? `${Hij} was ${esc(opsomming(p.beroep.split(", ")))}.` : `Als beroep staat genoteerd: ${esc(p.beroep)}.`);
  }
  if (ovl || p.overlijdensplaats) {
    const begraven = ovl?.wat === "begraven";
    let leeftijd = "";
    // Is niet zeker wanneer iemand werd geboren of overleed, dan noemen we geen leeftijd.
    const vaag = geb?.twijfel || /–/.test(p.geboren) || /^(vóór|na) /.test(p.overleden);
    if (geb?.dag && ovl?.dag && !vaag) leeftijd = (geb.wat || begraven ? "ongeveer " : "") + Math.floor((getal(ovl.dag) - getal(geb.dag)) / 10000);
    else if (p.geboortejaar && p.sterfjaar && !vaag) leeftijd = `ongeveer ${p.sterfjaar - p.geboortejaar}`;
    zinnen.push(`${Hij} ${begraven ? "werd" : "overleed"} ${ovl ? ovl.twijfel + esc(ovl.wanneer) : ""}${waar(p.overlijdensplaats)}${begraven ? " begraven" : ""}${leeftijd ? `, ${leeftijd} jaar oud` : ""}.`);
    if (ovl?.erbij) zinnen.push(ovl.erbij.wat === "begraven" ? `De begrafenis was op ${esc(ovl.erbij.op)}.` : `De aangifte was op ${esc(ovl.erbij.op)}.`);
  } else if (geb || p.geboorteplaats) zinnen.push(`Wanneer ${hij} overleed, weten we niet.`);
  if (ouders.length === 2 && p.zk.f === p.zk.m) zinnen.push(`${hoofd(zijn)} ouders waren ${MISSCHIEN[p.zk.f] ?? ""}${opsomming(ouders.map(wie))}.`);
  else if (ouders.length) zinnen.push(`${hoofd(ouders.map((o, i) => `${zijn} ${o === p.va ? "vader" : "moeder"} ${i ? "" : "was "}${MISSCHIEN[o === p.va ? p.zk.f : p.zk.m] ?? ""}${wie(o)}`).join(" en "))}.`);
  const perPartner = new Map();
  for (const k of [...p.kinderen].sort(opJaar)) { const q = k.va === p ? k.mo : k.va; perPartner.set(q, [...(perPartner.get(q) ?? []), k]); }
  for (const [q, kinderen] of perPartner) zinnen.push(`${q ? `${naam1(p)} en ${wie(q)} waren` : `${naam1(p)} was`} ${MISSCHIEN[zekerVan(p, kinderen)] ?? ""}de ${q ? "ouders" : ouder} van ${opsomming(kinderen.map(wie))}.`);
  const uitIndex = [geb?.index && (geb.wat === "gedoopt" ? "de doop" : "de geboorte"), ovl?.index && (ovl.wat === "begraven" ? "de begrafenis" : "het overlijden")].filter(Boolean);
  return `<p class="zin">${zinnen.join(" ").replace(/ {2,}/g, " ")}</p>${uitIndex.length ? `<p class="klein">De datum van ${opsomming(uitIndex)} komt uit een index. De akte zelf is niet gelezen.</p>` : ""}`;
}
const alinea = (tekst) => tekst.split(/\n+/).map((t) => `<p>${esc(t)}</p>`).join("");
/** Een lang verhaal: "## " is een kopje, "- " een punt in een lijst, al het andere een alinea. */
const lang = (tekst) => tekst.split(/\n+/).map((t) => (t.startsWith("## ") ? `<h2>${esc(t.slice(3))}</h2>` : t.startsWith("- ") ? `<li>${esc(t.slice(2))}</li>` : `<p>${esc(t)}</p>`))
  .join("").replace(/(?:<li>.*?<\/li>)+/g, "<ul>$&</ul>");
const kortom = (tekst, n) => (tekst.length > n ? `${tekst.slice(0, n).replace(/\s\S*$/, "")}…` : tekst);
const verhaalkaart = (kant, v, h = "h3") => `<a class="stuk" href="#/${kant.id}/verhaal/${esc(v.id)}"><div><${h}>${esc(v.titel)}</${h}><p>${esc(kortom(v.tekst.split("\n")[0], 190))}</p>${v.tijd ? `<small>${esc(hoofd(v.tijd))}</small>` : ""}</div></a>`;
const bronregel = (kant, b) => (b.scan ? `<a class="li metscan" href="#/${kant.id}/akte/${esc(b.scan)}"><img src="${beeld(kant, b.scan, "klein")}" alt="" loading="lazy"><span><b>${esc(b.tekst)}</b>${b.archief ? `<small>${esc(b.archief)}</small>` : ""}</span></a>` : `<div class="li"><span>${esc(b.tekst)}${b.archief ? `<small>${esc(b.archief)}</small>` : ""}</span>${b.link ? `<a class="lnk" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Bekijk bij het archief</a>` : ""}</div>`);
const tabs = (kant, p, open) => `<nav class="tabs" aria-label="Weergave">${[["kaart", "Kaart"], ["lijnen", "Levenslijnen"], ["overzicht", "Overzicht"]]
  .map(([k, t]) => `<a href="#/${kant.id}/${k}/${esc(p.id)}"${k === open ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
const gewoon = (inhoud, klas = "") => ({ html: `<div class="vel"><article class="open gewoon${klas && ` ${klas}`}">${inhoud}</article></div>` });
const smal = (inhoud) => gewoon(inhoud, "smal"); // voor tekst en formulieren
const vanaf = (p) => p.geboortejaar ?? p.sterfjaar - ONBEKEND;
const totEnMet = (p) => p.sterfjaar ?? p.geboortejaar + ONBEKEND;
const gedateerd = (p) => !p.levend && Boolean(p.geboortejaar ?? p.sterfjaar);
/** De naaste familie van p: ouders, grootouders, partner en twee generaties verder. */
function naasten(p) {
  const wie = new Set([p]);
  const omhoog = (q, n) => { for (const o of [q.va, q.mo]) if (o) { wie.add(o); if (n > 1) omhoog(o, n - 1); } };
  const omlaag = (q, n) => {
    for (const ander of partners(q)) wie.add(ander);
    if (n) for (const k of q.kinderen) { wie.add(k); omlaag(k, n - 1); }
  };
  omhoog(p, 2);
  omlaag(p, 2);
  return wie;
}
/** Elk leven bestaat uit de kleuren van de voorouders die in beeld zijn. */
function kleuren(p, wie) {
  const eigen = new Map();
  const stof = (q) => {
    const ouders = [q.va, q.mo];
    if (!ouders.some((o) => wie.has(o))) return [[q, 1]];
    return ouders.flatMap((o) => (wie.has(o) ? stof(o).map(([w, d]) => [w, d / 2]) : [[null, 0.5]]));
  };
  const eerst = stof(p).map(([q]) => q).filter(Boolean); // de voorouders van p krijgen de duidelijkste kleuren
  for (const q of new Set([...eerst, ...[...wie].sort(opJaar)])) {
    if (!wie.has(q.va) && !wie.has(q.mo)) eigen.set(q, KLEUREN[eigen.size % KLEUREN.length]);
  }
  const kleur = (q) => eigen.get(q) ?? GRIJS;
  const doek = (q) => {
    let a = 0;
    const banen = stof(q).map(([w, d]) => { const baan = `${kleur(w)} ${a * 100}% ${(a + d) * 100}%`; a += d; return baan; });
    return `linear-gradient(${banen.length > 1 ? banen.join(",") : `${banen[0]},${banen[0]}`})`;
  };
  return { stof, kleur, doek };
}
/** Een onbekend begin of einde vervaagt. */
function vaag(p) {
  if (p.geboortejaar && p.sterfjaar) return "";
  const m = `linear-gradient(${p.sterfjaar ? 270 : 90}deg,#000 15%,transparent)`;
  return `;-webkit-mask-image:${m};mask-image:${m}`;
}
function as(rijen) {
  const van = Math.floor((Math.min(...rijen.map(vanaf)) - 4) / 20) * 20;
  const tot = Math.ceil((Math.max(...rijen.map(totEnMet)) + 4) / 20) * 20;
  return { van, tot, x: (jaar) => ((jaar - van) / (tot - van)) * 100 };
}
function gebeurd(kant, mensen, van, tot) {
  const uit = LAND.filter(([j]) => j >= van && j <= tot).map(([jaar, tekst]) => ({ jaar, tekst }));
  for (const p of mensen) {
    if (p.levend) continue;
    const zin = (datum, woord, plaats) => {
      const doop = datum?.match(/^(?:mogelijk |waarschijnlijk )?(gedoopt|begraven) /)?.[1];
      const hoe = /^rond|–/.test(datum ?? "") ? "rond dit jaar " : /^(mogelijk|waarschijnlijk)/.test(datum ?? "") ? "waarschijnlijk " : "";
      return `${p.naam} is ${hoe}${doop ?? woord}${plaats ? ` in ${plaats}` : ""}.`;
    };
    if (p.geboortejaar) uit.push({ jaar: p.geboortejaar, p, tekst: zin(p.geboren, "geboren", p.geboorteplaats) });
    if (p.sterfjaar) uit.push({ jaar: p.sterfjaar, p, tekst: zin(p.overleden, "overleden", p.overlijdensplaats) });
  }
  return uit.sort((a, b) => a.jaar - b.jaar);
}
function meelezen(delen) {
  const schouw = zoek("#schouw");
  const scan = schouw.querySelector(".scan");
  const hier = schouw.querySelector(".hier");
  let zoom = 1;
  let deel = null;
  /** Zet het gekozen deel in het midden, of houdt anders het midden vast. */
  const zet = (nieuw, vloeiend) => {
    const midden = deel ? [(deel.vak[0] + deel.vak[2]) / 2, (deel.vak[1] + deel.vak[3]) / 2]
      : [(schouw.scrollLeft + schouw.clientWidth / 2) / scan.offsetWidth, (schouw.scrollTop + schouw.clientHeight / 2) / scan.offsetHeight];
    zoom = nieuw;
    scan.style.width = `${zoom * 100}%`;
    schouw.scrollTo({ left: midden[0] * scan.offsetWidth - schouw.clientWidth / 2, top: midden[1] * scan.offsetHeight - schouw.clientHeight / 2, behavior: vloeiend ? "smooth" : "instant" });
    zoek("#kleiner").disabled = zoom <= 1;
    zoek("#groter").disabled = zoom >= 5;
  };
  zoek("#groter").addEventListener("click", () => zet(zoom * 1.5));
  zoek("#kleiner").addEventListener("click", () => zet(Math.max(1, zoom / 1.5)));
  zoek(".delen").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-deel]");
    if (!knop) return;
    for (const k of document.querySelectorAll("[data-deel]")) k.setAttribute("aria-pressed", String(k === knop));
    deel = delen[knop.dataset.deel];
    const [links, boven, rechts, onder] = deel.vak.map((v) => v * 100);
    hier.hidden = false;
    hier.style.cssText = `left:${links}%;top:${boven}%;width:${rechts - links}%;height:${onder - boven}%`;
    // Zo ver inzoomen dat het deel de breedte vult en leesbaar is.
    const passend = Math.min(3, Math.max(1, 0.94 / (deel.vak[2] - deel.vak[0])));
    zet(Math.max(zoom, passend), true);
  });
  zet(1);
}
/** Alle voorouders van q, elk één keer. */
function voorouders(q) {
  const wie = new Set();
  const omhoog = (o) => { if (o && !wie.has(o)) { wie.add(o); omhoog(o.va); omhoog(o.mo); } };
  omhoog(q.va);
  omhoog(q.mo);
  return wie;
}
const OPEN = 3; // zo veel generaties boven de eerste staan meteen open
/** Het overzicht met drie generaties: de ouders als paar boven hun kind. */
function tekenPaar(kant, p) {
  const vak = zoek("#boom");
  const doos = (q, rol, kind, klas = "") => {
    if (!q) return `<div class="doos leeg"><small>${rol} van ${naam1(kind)}</small><span>niet bekend</span></div>`;
    const terug = klas === "oud" ? voorouders(q).size : 0;
    return `<div class="doos ${klas}${twijfel(q)}">${rol ? `<small>${rol} van ${naam1(kind)}</small>` : ""}<a class="n" href="#/${kant.id}/kaart/${esc(q.id)}">${esc(q.naam)}</a><span class="j">${jaren(q)}</span>${terug ? link(kant, `overzicht/${esc(q.id)}`, `+ ${terug} verder terug`, "lnk verder") : ""}</div>`;
  };
  const paar = (kind, klas) => (kind.va || kind.mo ? `<div class="paar ${klas}">${doos(kind.va, "Vader", kind, klas)}${doos(kind.mo, "Moeder", kind, klas)}</div>` : "");
  const boven = [p.va, p.mo].map((q, i) => (q && paar(q, "oud")
    ? `<div class="kant" data-stijl="--tak:${KLEUREN[i]}">${paar(q, "oud")}</div>`
    : `<div class="kant geen">${q ? `De ouders van ${naam1(q)} zijn niet gevonden.` : ""}</div>`)).join("");
  const wie = [p, p.va, p.mo, p.va?.va, p.va?.mo, p.mo?.va, p.mo?.mo].filter(Boolean);
  const kinderen = [...p.kinderen].sort(opJaar);
  vak.innerHTML = `<div class="row"><button type="button" class="btn o" id="vorm">Toon de hele lijn terug</button></div>
<div class="drie">${p.va?.va || p.va?.mo || p.mo?.va || p.mo?.mo ? `<h2>Grootouders</h2><div class="rij">${boven}</div>` : ""}
${p.va || p.mo ? `<h2>Ouders</h2><div class="rij ouders">${paar(p, "")}</div>` : `<p class="geen">De ouders van ${naam1(p)} zijn niet gevonden.</p>`}
<h2>Deze persoon</h2><div class="rij zelf">${doos(p, "", null, "ik")}</div></div>
${kinderen.length ? `<p class="onder">${kinderen.length > 1 ? "Kinderen" : "Kind"}: ${kinderen.map((k) => link(kant, `overzicht/${esc(k.id)}`, esc(k.naam))).join(", ")}</p>` : ""}
${wie.some(twijfel) ? '<p class="klein">Een stippellijn betekent: waarschijnlijk of niet zeker.</p>' : ""}`;
  stijlen(vak);
}
/** Het overzicht in de vorm die is gekozen, met de knop naar de andere vorm. */
function tekenOverzicht(kant, p) {
  (stand.lijn ? tekenBoom : tekenPaar)(kant, p);
  zoek("#vorm").addEventListener("click", () => {
    stand.lijn = !stand.lijn;
    tekenOverzicht(kant, p);
    zoek("#vorm").focus({ preventScroll: true });
  });
}
/** De hele lijn terug: boven elke naam de tak van de vader, eronder die van de moeder. */
function tekenBoom(kant, p) {
  const vak = zoek("#boom");
  const { begin, wortel, spil } = kant;
  const past = begin === p || voorouders(begin).has(p);
  const top = past && !stand.heel[kant.id] ? begin : p === wortel ? wortel : spil;
  const open = (stand.uitgeklapt[kant.id] ??= new Map()); // alleen wat iemand zelf open of dicht deed
  const wieLoopt = new Set([p]); // de weg van de eerste naar deze persoon staat altijd open
  for (const q of [top, ...voorouders(top)]) if (voorouders(q).has(p)) wieLoopt.add(q);
  const kleur = new Map([top.va?.va, top.va?.mo, top.mo?.va, top.mo?.mo].map((q, i) => [q, KLEUREN[i]]));
  const tak = (q, diep, welke, kind) => {
    const ouders = [q.va, q.mo].filter(Boolean);
    const isOpen = open.get(q.id) ?? (diep < OPEN || (wieLoopt.has(q) && q !== p));
    const meer = ouders.length ? voorouders(q).size : 0;
    const tekst = isOpen ? "inklappen" : `+ ${meer} verder terug`;
    const knop = ouders.length && diep ? `<button type="button" class="lnk" data-tak="${esc(q.id)}" aria-expanded="${isOpen}" aria-label="${tekst}: ${esc(q.naam)}">${tekst}</button>` : "";
    const stijl = kleur.get(q) ? ` data-stijl="--tak:${kleur.get(q)}"` : "";
    return `<div class="tak ${welke}${twijfel(q)}${stijl && " eigen"}"${stijl}>${isOpen && q.va ? tak(q.va, diep + 1, "va", q) : ""}<div class="mens${isOpen && q.va ? " op" : ""}${isOpen && q.mo ? " neer" : ""}"><a href="#/${kant.id}/kaart/${esc(q.id)}"${q === p ? ' class="ik"' : ""}><span class="n">${esc(q.naam)}</span> <span class="j">${kind ? `${welke === "va" ? "vader" : "moeder"} van ${naam1(kind)}, ` : ""}${jaren(q)}</span></a>${knop}</div>${isOpen && q.mo ? tak(q.mo, diep + 1, "mo", q) : ""}</div>`;
  };
  const keuze = past && begin !== spil ? `<button type="button" id="heel">${top === begin ? `Begin bij ${esc(spil.naam)}` : `Begin bij ${esc(begin.naam)}`}</button>` : "";
  vak.innerHTML = `<p class="wie">Boven elke naam staat de vader, eronder de moeder.</p>
<div class="stap knoppen"><button type="button" id="vorm">Toon drie generaties</button>${keuze}<button type="button" id="alles">Alles uitklappen</button><button type="button" id="dicht">Alles inklappen</button></div>
<div class="boom">${tak(top, 0, "eerste")}</div><p class="klein">Een stippellijn betekent: waarschijnlijk of niet zeker.</p>`;
  stijlen(vak);
  const opnieuw = (kiezer) => { tekenOverzicht(kant, p); zoek(kiezer)?.focus({ preventScroll: true }); };
  zoek("#heel")?.addEventListener("click", () => { stand.heel[kant.id] = top === begin; opnieuw("#heel"); });
  zoek("#alles").addEventListener("click", () => { for (const q of kant.mensen) open.set(q.id, true); opnieuw("#alles"); });
  zoek("#dicht").addEventListener("click", () => { open.clear(); opnieuw("#dicht"); });
  vak.querySelector(".boom").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-tak]");
    if (!knop) return;
    const hoogte = knop.getBoundingClientRect().top;
    const { tak: id } = knop.dataset;
    open.set(id, knop.getAttribute("aria-expanded") !== "true");
    opnieuw(`[data-tak="${CSS.escape(id)}"]`);
    // Houd de naam waarop je tikte op dezelfde plek, ook als er erboven iets bij komt.
    scrollBy({ top: zoek(`[data-tak="${CSS.escape(id)}"]`).getBoundingClientRect().top - hoogte, behavior: "instant" });
  });
}
/** De schuif onder Levenslijnen: hoe oud was iedereen in dit jaar? */
function schuif(kant, p, rijen, t) {
  const alles = gebeurd(kant, rijen, t.van, t.tot);
  const stappen = [...new Set(alles.map((g) => g.jaar))];
  const sleutel = `${kant.id}/${p.id}`;
  const begin = () => {
    if (!gedateerd(p)) return rijen.at(-1).geboortejaar ?? rijen.at(-1).sterfjaar;
    const kind = p.kinderen.map((k) => k.geboortejaar).filter((j) => j && j <= totEnMet(p))[0];
    return kind ?? p.geboortejaar ?? p.sterfjaar;
  };
  const zet = (jaar) => {
    stand.jaar = { [sleutel]: jaar };
    zoek("#jaar").textContent = jaar;
    zoek("#jr").value = jaar;
    zoek(".nu").style.left = `${t.x(jaar)}%`;
    const ster = zoek(".st");
    if (ster) { ster.style.left = `${t.x(jaar)}%`; ster.hidden = jaar < vanaf(p) || jaar > totEnMet(p); }
    const nu = alles.filter((g) => g.jaar === jaar);
    const levend = rijen.filter((q) => jaar >= vanaf(q) && jaar <= totEnMet(q) && q.geboortejaar && q.sterfjaar).length;
    zoek("#toen").textContent = nu.map((g) => g.tekst).join(" ") || (levend ? `In dit jaar ${levend === 1 ? "leeft er 1" : `leven er ${levend}`} van deze familieleden.` : "");
    for (const q of rijen) {
      const rij = zoek(`.r[data-wie="${CSS.escape(q.id)}"]`);
      rij.classList.toggle("weg", jaar < vanaf(q) || jaar > totEnMet(q));
      const rond = /^rond|–/.test(q.geboren ?? "") ? "ongeveer " : "";
      rij.querySelector(".lt").textContent = jaar === q.geboortejaar ? ", geboren" : jaar === q.sterfjaar ? ", overleden" : q.geboortejaar ? `, wordt ${rond}${jaar - q.geboortejaar}` : "";
    }
    zoek("#eerder").disabled = jaar <= stappen[0];
    zoek("#later").disabled = jaar >= stappen.at(-1);
  };
  const nu = () => Number(zoek("#jr").value);
  zoek("#jr").addEventListener("input", () => zet(nu()));
  zoek("#eerder").addEventListener("click", () => zet(stappen.findLast((j) => j < nu())));
  zoek("#later").addEventListener("click", () => zet(stappen.find((j) => j > nu())));
  zet(stand.jaar[sleutel] ?? begin());
}
/** Zet de keuzes van Instellingen op de pagina. */
function letters() {
  const { classList } = document.documentElement;
  classList.toggle("groot", localStorage.getItem("groot") === "ja");
  for (const kleur of ["licht", "donker"]) classList.toggle(kleur, localStorage.getItem("kleur") === kleur);
}
const HOOFD = { start: "start", kaart: "kaart", lijnen: "kaart", overzicht: "kaart", akte: "kaart", zoeken: "zoeken", verhalen: "verhalen", verhaal: "verhalen" };
/** De weg door de app: waar was je, hoe heette het en hoe ver had je gescrold? */
const spoor = [];
function terugknop(kant, scherm) {
  const vorige = spoor.at(-2);
  if (["start", "verhalen", "zoeken", "meer"].includes(scherm)) return; // die staan al in het menu
  if (!vorige && HOOFD[scherm]) return;
  const knop = document.createElement("a");
  knop.className = "terug lnk";
  knop.href = vorige?.adres ?? `#/${kant.id}/meer`;
  knop.textContent = `Terug naar ${kortom(vorige?.titel ?? "Meer", 34)}`;
  if (vorige) knop.addEventListener("click", (e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); history.back(); } });
  const tabs = zoek("#blad .tabs");
  if (tabs) tabs.append(knop);
  else zoek("#blad .open").prepend(knop);
}
/** De beveiliging staat geen stijl in html toe, dus zetten we die hier. */
function stijlen(vak) { for (const el of vak.querySelectorAll("[data-stijl]")) el.style.cssText = el.dataset.stijl; }

const MAIL = "foto@onzestambomen.nl"; // zelfde adres als in de app, die de mail zelf uitleest
const MISSCHIEN = { w: "waarschijnlijk ", o: "mogelijk " };
const ZEKERHEID = { z: "zeker", w: "waarschijnlijk", o: "onzeker" };
const UITLEG = {
  z: "Gelezen in de akte of het kerkboek zelf.",
  w: "Uit een index, of goed onderbouwd maar niet zelf in een akte gelezen.",
  o: "Alleen uit een online stamboom of een onzekere lezing. Nog controleren.",
};
const ARCHIEF = {
  SALHA: "Streekarchief Langstraat Heusden Altena", FRL: "Tresoar, Leeuwarden (AlleFriezen)", SAB: "Stadsarchief Breda", BHIC: "Brabants Historisch Informatie Centrum",
  GRA: "Groninger Archieven",
  NHA: "Noord-Hollands Archief", WFA: "Westfries Archief", WBA: "West-Brabants Archief", NLE: "Nieuw Land Erfgoedcentrum", DAR: "Drents Archief",
  NA: "Nationaal Archief", FS: "FamilySearch", LIT: "Uitgave", OBG: "Online Begraafplaatsen", "": "Krant",
};

// ---- gegevens: van data.js naar de vorm die de app gebruikt

const MND = { jan: "januari", feb: "februari", mrt: "maart", apr: "april", mei: "mei", jun: "juni", jul: "juli", aug: "augustus", sep: "september", okt: "oktober", nov: "november", dec: "december" };
/** "ca. 1750, plaats (index)" wordt datum, plaats en jaar. Zelfde regels als maak.js van de app. */
function moment(t) {
  if (!t) return [null, null, null];
  const index = /index\)/.test(t);
  t = t.replace(/\s*\(index\)|; index(?=\))/, "");
  let extra = "";
  t = t.replace(/(?:;\s*|\s*\()((?:gedoopt|begraven|aangifte) [^();]+)\)?$/, (_, x) => { extra = `, ${x}`; return ""; });
  t = t.replace(/\s*\((gedoopt [^)]+)\)/, (_, x) => { extra = `, ${x}`; return ""; });
  let datum = "";
  let plaats = "";
  if (!/\d/.test(t)) plaats = t;
  else {
    const m = t.match(/^(.*?\d{4}(?:–\d{4})?)(?:,\s*|\s+)?(.*)$/);
    datum = m[1];
    plaats = m[2].replace(/^\((.*)\)$/, "$1");
  }
  datum = (datum + extra).replace(/\bca\. /, "rond ").replace(/\b(jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)\b/g, (x) => MND[x]);
  if (index && datum) datum += " (volgens een index)";
  return [datum || null, plaats || null, datum ? Number(datum.match(/\d{4}/)[0]) : null];
}

const scanNaam = (pad) => pad.split("/").pop();
const kant = (() => {
  const zij = SIDES[SITE];
  const mensen = PERSONS.map((r) => {
    if (r.living) return { id: r.id, naam: r.ln || "Levend", levend: 1, zk: r.zk ?? {}, vader: r.f, moeder: r.m, kinderen: [], bronnen: [], verhalen: [], stap: null };
    const [geboren, geboorteplaats, geboortejaar] = moment(r.b);
    const [overleden, overlijdensplaats, sterfjaar] = moment(r.d);
    return {
      id: r.id, naam: r.n, levend: 0, geslacht: r.s, geboren, geboorteplaats, geboortejaar, overleden, overlijdensplaats, sterfjaar, beroep: r.o ?? null,
      vader: r.f, moeder: r.m, zeker: r.c, zk: r.zk ?? {}, ookbekend: r.alt?.replace(/^ook /, "") ?? null, toelichting: r.t ?? null, ruw: r, kinderen: [], bronnen: [], verhalen: [], stap: null,
    };
  });
  const op = new Map(mensen.map((p) => [p.id, p]));
  for (const p of mensen) {
    p.va = op.get(p.vader) ?? null;
    p.mo = op.get(p.moeder) ?? null;
    for (const [ouder, r] of [[p.va, "f"], [p.mo, "m"]]) if (ouder) { ouder.kinderen.push(p); ouder.band = p.zk[r]; } // hoe zeker is het dat dit een ouder is
    p.bronnen = (p.ruw?.src ?? []).map(([tekst, code, scan, adres]) => ({ p, tekst, archief: ARCHIEF[code], scan: scan ? scanNaam(scan) : null, link: adres || null }));
  }
  const verhalen = STORIES[SITE].map((s, i) => ({ id: `f${i + 1}`, titel: s.title, tijd: s.era.replace("ca. ", "rond "), tekst: s.text, media: STORYMEDIA[s.title], mensen: [...new Set(s.ids)].map((x) => op.get(x)).filter((p) => p && !p.levend) }));
  for (const v of verhalen) for (const p of v.mensen) p.verhalen.push(v);
  const wortel = mensen.find((p) => !p.kinderen.length);
  wortel.stap = 0;
  const rij = [wortel];
  for (const p of rij) for (const ouder of [p.va, p.mo]) if (ouder && ouder.stap === null) { ouder.stap = p.stap + 1; rij.push(ouder); }
  const spil = Boolean(wortel.va) !== Boolean(wortel.mo) ? wortel.va ?? wortel.mo : wortel;
  return { id: zij.name.toLowerCase().replace(/\s/g, ""), familie: zij.name, onder: zij.sub, op, mensen, verhalen, bronnen: mensen.flatMap((p) => p.bronnen), wortel, spil, begin: op.get(zij.start) };
})();
const doden = kant.mensen.filter((p) => !p.levend);
const { op } = kant;

const beeld = (_, scan, maat) => (maat === "klein" && THUMBS[`img/${scan}`]) || `img/${scan}`;
const aktedelen = (scan) => (TRANS[`img/${scan}`]?.parts ?? []).map(([kop, tekst, y0, y1, vertaling, x]) => {
  const [x0, x1] = x ?? TRANS[`img/${scan}`].x;
  return { kop, tekst, vertaling, vak: [x0, y0, x1, y1] };
});
const twijfel = (q) => (q.band && q.band !== "z" ? " los" : "");
/** Hoe zeker is p de ouder van deze kinderen? Bij verschil telt het minst zekere. */
const zekerVan = (p, kinderen) => kinderen.map((k) => k.zk[k.va === p ? "f" : "m"]).sort((a, b) => "owz".indexOf(a) - "owz".indexOf(b))[0];

// ---- kleine bouwstenen voor de openbare pagina

const label = (c) => (c ? `<span class="lbl ${c}" title="${esc(UITLEG[c])}">${ZEKERHEID[c]}</span>` : "");
const mens = (p, tekst = esc(p.naam)) => link(kant, `kaart/${esc(p.id)}`, tekst);
/** De app zoekt de kaart op met het nummer tussen haakjes achteraan, en neemt titel en bron van een foto over uit de drie regels onderaan. */
const mailto = (naam, nummer) => `mailto:${MAIL}?subject=${encodeURIComponent(`Reactie op ${naam}${nummer ? ` (${nummer})` : ""}`)}&body=${encodeURIComponent("\r\n\r\nStuur je een foto mee? Vul dit dan in.\r\nWie of wat staat erop:\r\nWanneer:\r\nVan wie is de foto:\r\n")}`;
const schilderij = () => ({ src: HERO.img, alt: HERO.cap, onderschrift: esc(HERO.cap), midden: 100 });
const held = (titel) => { const b = schilderij(); return `<div class="held"><img class="foto-boven" src="${b.src}" alt="${esc(b.alt)}" data-stijl="object-position:50% ${b.midden}%"><div class="kolom titel">${titel}</div><p class="herkomst">${b.onderschrift}</p></div>`; };
const jaarVan = (t) => Number(/(1[5-9]\d\d|20\d\d)/.exec(t ?? "")?.[1]) || null;
const wieIsWie = `<ul class="labels">${Object.keys(UITLEG).map((c) => `<li>${label(c)} ${UITLEG[c]}</li>`).join("")}</ul>`;

const uitleg = () => `<ul class="uitleg"><li><b>Boom</b> begint bij ${esc(kant.begin.naam)}. Tik op een naam om die kaart te openen. Daar lees je wie iemand was, met de aktes erbij.</li>
<li>Boven elke kaart staan drie tabs: <b>Kaart</b>, <b>Levenslijnen</b> (wie leefden tegelijk) en <b>Overzicht</b> (ouders en grootouders, of de hele lijn terug).</li>
<li>Onder <b>Meer</b> vind je de landkaart, de tijdlijn, de waaier, beroepen, alle aktes en de open vragen.</li></ul>`;

/** Vier dingen tellen mee: geboorte of doop, overlijden, beide ouders en een scan van een akte. */
function uitgezocht(p) {
  const vast = (t) => Boolean(jaarVan(t)) && !/ca\.|mogelijk|waarschijnlijk|aanname|vóór|–/.test(t);
  const alles = [["geboorte of doop", vast(p.ruw.b)], ["overlijden", vast(p.ruw.d)], ["beide ouders", Boolean(p.va && p.mo)], ["een scan van een akte", p.bronnen.some((b) => b.scan)]];
  return { n: alles.filter((x) => x[1]).length, mist: alles.filter((x) => !x[1]).map((x) => x[0]) };
}

const handtekening = ([id, src, tekst, akte], metNaam) => `<a class="hand" href="#/${kant.id}/akte/${esc(scanNaam(akte))}"><img src="${esc(src)}" alt="Handtekening: ${esc(tekst)}" loading="lazy">${metNaam ? `<b>${esc(op.get(id).naam)}</b>` : ""}<small>${esc(tekst)}</small></a>`;

function beeldenband(p) {
  const mooi = (b) => (/bidprent|bruiloft|krant|courant|foto|portret/i.test(b.tekst + b.archief) ? 0 : /huwelijk|trouw/i.test(b.tekst) ? 1 : 2);
  const scans = [...new Map(p.bronnen.filter((b) => b.scan).map((b) => [b.scan, b])).values()].sort((a, b) => mooi(a) - mooi(b)).slice(0, 2);
  return `<section class="band"><div class="kolom"><h2>Uit het leven van ${naam1(p)}</h2><div class="beelden${scans.length ? "" : " zonder"}">${scans.map((b) => `<a href="#/${kant.id}/akte/${esc(b.scan)}"><img src="${beeld(kant, b.scan, "groot")}" alt="" loading="lazy"><b>${esc(b.tekst)}</b><small>Tik om de akte mee te lezen</small></a>`).join("")}
<div class="oproep"><h3>Weet jij meer over ${naam1(p)}?</h3><p>Zie je een fout, of heb je een aanvulling of een foto? Mail het naar de samensteller.</p><a class="btn" href="${esc(mailto(p.naam, p.id))}">Mail de samensteller</a><p class="klein">${MAIL}</p></div></div></div></section>`;
}

function gegevens(p) {
  const rij = (kop, tekst, c) => `<div class="li"><span><small>${kop}</small>${tekst}</span>${label(c)}</div>`;
  const u = uitgezocht(p);
  return `<section class="deel"><h2>Hoe zeker is het?</h2><div><div class="lijst">${[
    p.ruw.b && rij(/gedoopt/.test(p.ruw.b) ? "Geboorte of doop" : "Geboren", esc(p.ruw.b), p.zk.b),
    p.ruw.d && rij(/^begraven/.test(p.ruw.d) ? "Begraven" : "Overleden", esc(p.ruw.d), p.zk.d),
    p.va && rij("Vader", mens(p.va), p.zk.f),
    p.mo && rij("Moeder", mens(p.mo), p.zk.m),
  ].filter(Boolean).join("")}</div><p class="klein onder">Uitgezocht: ${u.n} van de 4. ${u.mist.length ? `Nog te vinden: ${opsomming(u.mist)}.` : "Geboorte of doop, overlijden, ouders en een akte zijn gevonden."}</p></div></section>`;
}

// ---- landkaarten

const PN = Object.keys(PLACES).sort((a, b) => b.length - a.length);
const plaatsIn = (t) => (t ? PN.find((n) => new RegExp(`(^|[^A-Za-zÀ-ÿ])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-zÀ-ÿ]|$)`).test(t)) ?? null : null);

/** Wie werd waar geboren, trouwde er of overleed er? */
function plaatsen() {
  const uit = new Map();
  const zet = (plaats, p, wat, jaar) => { if (!plaats) return; if (!uit.has(plaats)) uit.set(plaats, []); uit.get(plaats).push({ p, wat, jaar }); };
  for (const p of doden) {
    const na = (t) => (t ?? "").split(",").slice(1).join(",");
    zet(plaatsIn(na(p.ruw.b) || (p.ruw.b && !/\d/.test(p.ruw.b) ? p.ruw.b : "")), p, /gedoopt/.test(p.ruw.b) ? "gedoopt" : "geboren", p.geboortejaar);
    zet(plaatsIn(na(p.ruw.d)), p, /begraven/.test(p.ruw.d) ? "begraven" : "overleden", p.sterfjaar);
    for (const b of p.bronnen) {
      const m = /^(Huwelijksakte|Huwelijk|Trouwboek|Trouwen|Ondertrouw)( RK| NH)? (.+?) (\d{4})/.exec(b.tekst);
      const plaats = m && plaatsIn(m[3]);
      if (plaats && !uit.get(plaats)?.some((e) => e.p === p && e.wat === "getrouwd")) zet(plaats, p, "getrouwd", Number(m[4]));
    }
  }
  return uit;
}

/** Tekent land, water en grenzen in een uitsnede. */
function ondergrond(z, w, n, o, W) {
  const k = Math.cos(((z + n) / 2) * Math.PI / 180);
  const schaal = W / ((o - w) * k);
  const H = Math.round((n - z) * schaal);
  const X = (lengte) => Number(((lengte - w) * k * schaal).toFixed(1));
  const Y = (breedte) => Number(((n - breedte) * schaal).toFixed(1));
  const ring = (r) => `M${r.map(([l, b]) => `${X(l)},${Y(b)}`).join("L")}Z`;
  const landen = Object.values(GEO.land);
  return { X, Y, H, svg: `<path class="grond" d="${landen.flat().map(ring).join("")}"/><path class="water" d="${GEO.lakes.map(ring).join("")}"/>` };
}

// ---- voorlezen: ingesproken stukken uit geluid/, en anders de stem van de telefoon of computer zelf

const GELUID = new Set(["04228544f940b39b", "05d934fe35fc993e", "137a138f9b5188bf", "14dfa7830327d406", "1817cd67953ff89b", "1b667cbfca238fac", "22d1edd55dc8b38c", "23f819f5f08a4dc7", "2564b88eeea42ed4", "2dece08bcb7dfc38", "326a08c4daaabe90", "328ecbd929cbd951", "344fea179378ac10", "3e9448e2179393cf", "41b96478928578b5", "4212ef5f4658ed01", "43d070e1d953f44d", "4734dddc733e842b", "473a8b43be7d79dd", "47873f3bf3be3a77", "540dfdd19f9f6a8d", "5623d88e5c8e8c34", "61c1026a672b52af", "621f494d56d15033", "6248ddfa4d28fb15", "646035a2fb6be3b5", "682e351aeaab2a4e", "6b6fcee9e44c9ce6", "6dceb377ace99479", "727f4a071ef85e68", "745c095da927e946", "762efe5fb7eb74eb", "773f4591830a0e7f", "7880b3a989b9b2bf", "8235dc9ff35e98cb", "88f47ab5eabf0079", "8a38042a7dbd14f0", "8fbbe7fa1faa4d27", "9086ba5423ffd7ea", "925158cf227d61b7", "95d21dfbe34d2e83", "9c7a90488a2effd0", "9e0d5e5d43f276cf", "a1b5446119dd50b9", "a235a72a05734f76", "a6554cfeadba4ce0", "a69f418583f858c0", "a7f675b81d0a4d60", "ad891f0da37f609e", "b3faebacc008a391", "ba72675bebdf7e5a", "bebc9ff7fcd1b622", "c1018bf1c9a43080", "c3378917aecd095d", "c66ac165e0ac05f5", "ca5cb27297a31435", "d46ee4ef2e26637f", "d65d65d730701669", "daf4a8347cd08518", "dc4455d8f757f9ac", "dc7c28dc446df75e", "dd361391846b9c7d", "ddba7d043466e26c", "e3c3fba993c19985", "e654959f7607ca97", "e89f4ddfe2ba8493", "efe6360594a43e35", "f3aeacc359cf3acc", "f6b54f6f6bf32d95", "f6cf3238b2b8a7f8"]); // app-vorm.py vult hier de namen van de mp3's in
const GELUIDV = "0932a960"; // verandert bij een nieuwe opname, zodat de browser niet de oude bewaart

const spreker = globalThis.speechSynthesis;
spreker?.getVoices(); // sommige browsers halen de stemmen pas op als je ernaar vraagt
const voorleesknop = () => (spreker || GELUID.size ? '<div class="row voorlees"><button type="button" class="btn o" data-lees>Lees voor</button><button type="button" class="btn o" data-stop hidden>Stop</button><p role="status"></p></div><p class="s tikuitleg">Tik op een alinea om vanaf daar te luisteren.</p>' : "");

/** De beste Nederlandse stem op het apparaat zelf. Andere stemmen sturen de tekst naar bijvoorbeeld Google. */
function stemkeuze(stemmen) {
  const punten = (s) => (/^nl[-_]NL/i.test(s.lang) ? 2 : 0) + (/enhanced|premium|verbeterd|natural|siri/i.test(s.name) ? 1 : 0);
  return stemmen.filter((s) => s.localService && /^nl\b|^nl_/i.test(s.lang)).sort((a, b) => punten(b) - punten(a))[0];
}

/** Knipt een alinea in zinnen: van lange stukken raken sommige browsers de draad kwijt. */
function zinnenVan(tekst) {
  const los = Intl.Segmenter ? [...new Intl.Segmenter("nl", { granularity: "sentence" }).segment(tekst)].map((s) => s.segment) : tekst.match(/[^.!?]+[.!?]*["”’')]*\s*|[.!?]+/g) ?? [];
  const uit = [];
  for (const zin of los) {
    if (uit.length && /(?:^|[\s("“„])(?:\p{Lu}|St|nr|ca|ds|dr)\.\s*$/u.test(uit.at(-1))) uit.push(uit.pop() + zin); // "St. Vit" en "P. J." horen bij elkaar
    else uit.push(zin);
  }
  return uit.map((z) => z.trim().replace(/(\d)\s?–\s?(?=\d)/g, "$1 tot ")).filter((z) => /[\p{L}\d]/u.test(z));
}

/** De naam van het geluid bij een stuk tekst, net als in de app: het begin van de sha256. */
async function geluidsnaam(tekst) {
  const som = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst.replace(/\s+/g, " ").trim()));
  return [...new Uint8Array(som)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** Zet de knoppen op dit scherm aan. Leest de titel en alle tekst binnen "waar". */
function voorlezen(waar) {
  const rij = zoek("#blad .voorlees");
  if (!rij) return;
  const [knop, stop] = rij.querySelectorAll("button");
  const melding = rij.querySelector("p");
  const LUKTNIET = "Voorlezen lukt niet in deze browser.";
  const GEENSTEM = "Er staat geen Nederlandse stem op dit apparaat. Je kunt die toevoegen bij de instellingen voor spraak.";
  const stukken = [zoek("#blad h1"), ...document.querySelectorAll(`#blad ${waar} :is(h2,p,li)`)].map((blok) => ({ blok, zinnen: zinnenVan(blok.textContent) }));
  // alvast uitrekenen: op een iPhone mag geluid alleen beginnen in de klik zelf
  for (const s of GELUID.size ? stukken : []) geluidsnaam(s.blok.textContent).then((naam) => { if (GELUID.has(naam)) s.mp3 = `geluid/${naam}.mp3?v=${GELUIDV}`; }, () => {});
  const speler = new Audio(); // steeds dezelfde, want alleen die mag op een iPhone doorspelen
  let nu = 0;
  let zinNu = 0; // alleen voor de stem van het apparaat
  let beurt = 0; // telt op bij elke start en stop, zodat een oud stuk niets meer in gang zet
  let bezig = false;
  let begonnen = false;
  let licht;

  const toonStand = (tekst = "") => {
    knop.textContent = bezig ? "Pauze" : begonnen ? "Lees verder" : "Lees voor";
    stop.hidden = !begonnen;
    rij.classList.toggle("aan", begonnen); // dan blijven de knoppen in beeld
    melding.textContent = tekst;
  };
  const markeer = (blok) => {
    const oud = zoek("#blad .leest");
    if (oud === blok) return;
    const inBeeld = (b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const volgen = blok && (!oud || inBeeld(oud)); // wie zelf is weggescrold, blijft waar die is
    oud?.classList.remove("leest");
    blok?.classList.add("leest");
    if (volgen && blok.getBoundingClientRect().bottom > innerHeight) blok.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  };
  const houOp = (tekst) => {
    beurt++;
    bezig = false;
    speler.pause();
    spreker?.cancel();
    meld({ stop: true });
    licht?.then((l) => l?.release());
    licht = undefined;
    toonStand(tekst);
  };
  const klaar = (tekst) => { nu = zinNu = 0; begonnen = false; speler.removeAttribute("src"); markeer(null); houOp(tekst); };
  const volgend = () => { nu++; zinNu = 0; lees(); };
  const meld = (detail) => document.dispatchEvent(new CustomEvent("voorlees", { detail })); // voor de tijdlijn

  const speel = ({ mp3 }, mijn) => {
    if (speler.getAttribute("src") !== mp3) speler.src = mp3; // na een pauze gaat hij verder waar hij was
    speler.onended = () => { if (mijn === beurt) { speler.removeAttribute("src"); volgend(); } };
    const mislukt = () => { if (mijn === beurt && stukken[nu].mp3) { delete stukken[nu].mp3; lees(); } }; // dan de stem van het apparaat
    speler.onerror = mislukt;
    speler.ontimeupdate = () => { if (mijn === beurt && speler.duration) meld({ blok: stukken[nu]?.blok, naam: mp3.slice(7, 23), tijd: speler.currentTime, duur: speler.duration }); };
    speler.play().catch(mislukt);
    const straks = stukken[nu + 1]?.mp3;
    if (straks) fetch(straks).catch(() => {}); // alvast ophalen, zodat er geen gat valt
  };
  const zeg = ({ zinnen }, mijn) => {
    if (zinNu >= zinnen.length) return volgend();
    const stemmen = spreker?.getVoices() ?? [];
    const stem = stemkeuze(stemmen);
    if (!spreker || (stemmen.length && !stem)) return klaar(spreker ? GEENSTEM : LUKTNIET);
    const uiting = new SpeechSynthesisUtterance(zinnen[zinNu]);
    uiting.lang = stem?.lang.replace("_", "-") ?? "nl-NL";
    if (stem) uiting.voice = stem;
    uiting.rate = 0.95;
    const wacht = setTimeout(() => mijn === beurt && klaar(LUKTNIET), 8000);
    uiting.onstart = () => { clearTimeout(wacht); meld({ blok: stukken[nu].blok, deel: (zinNu + 1) / zinnen.length }); };
    uiting.onend = () => { clearTimeout(wacht); if (mijn === beurt) { zinNu++; zeg({ zinnen }, mijn); } };
    uiting.onerror = () => { clearTimeout(wacht); if (mijn === beurt) klaar(LUKTNIET); };
    voorlezen.uiting = uiting; // bewaren, anders ruimt Chrome hem soms op voor het einde
    spreker.speak(uiting);
  };
  const lees = () => {
    if (nu >= stukken.length) { meld({ einde: true }); return klaar(); }
    markeer(stukken[nu].blok);
    (stukken[nu].mp3 ? speel : zeg)(stukken[nu], beurt);
  };

  // De stem van het apparaat begint na een pauze opnieuw met de zin: echt pauzeren werkt niet op Android.
  knop.addEventListener("click", () => {
    if (bezig) return houOp();
    beurt++;
    bezig = begonnen = true;
    spreker?.cancel();
    licht = navigator.wakeLock?.request("screen").catch(() => null); // anders gaat het scherm uit en stopt de stem
    toonStand();
    lees();
  });
  stop.addEventListener("click", () => { klaar(); knop.focus(); });
  // tikken op een alinea: daar begint of gaat het voorlezen verder
  const vanaf = (i) => {
    if (begonnen && i === nu) { if (!bezig) knop.click(); return; }
    beurt++;
    spreker?.cancel();
    speler.pause();
    speler.removeAttribute("src");
    nu = i;
    zinNu = 0;
    if (bezig) lees();
    else knop.click(); // meteen, want op een iPhone mag geluid alleen in de tik zelf beginnen
  };
  stukken.forEach(({ blok }, i) => {
    if (!i) return; // de titel niet: daarvoor is de knop
    blok.classList.add("tikbaar");
    blok.addEventListener("click", (e) => { if (!e.target.closest("a, button") && !String(getSelection())) vanaf(i); });
  });
  addEventListener("hashchange", () => klaar(), { once: true });
  addEventListener("pagehide", () => klaar(), { once: true });
}
// ---- de meelopende tijdlijn naast een verhaal (gegevens: tijdlijn-maak.cjs)

/** Zet de tijdlijn in "paneel" en laat hem meelopen met het scrollen en met het voorlezen van de tekst in "lees". */
function tijdlijn(lees, paneel, data) {
  const maak = (soort, klas, tekst) => { const e = document.createElement(soort); if (klas) e.className = klas; if (tekst) e.textContent = tekst; return e; };
  const rustig = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const baan = maak("div", "tl-baan");
  const onzeker = data.rijen.some((r) => r.lijn === "w" || r.lijn === "o");
  const kop = maak("div", "tl-kop");
  kop.append(maak("strong", "", "Wie is wie"));
  const uitleg = maak("span");
  const teken = (klas, tekst) => uitleg.append(maak("i", klas), ` ${tekst} `);
  if (onzeker) { teken("tl-streep", "zeker"); teken("tl-streep tl-sw", "waarschijnlijk"); if (data.rijen.some((r) => r.lijn === "o")) teken("tl-streep tl-so", "mogelijk"); }
  if (data.rijen.some((r) => r.zij)) teken("tl-kader", "geen voorouder");
  kop.append(uitleg);
  paneel.append(kop, baan);

  const rijen = data.rijen.map((r) => {
    const el = maak("div", `tl-rij${r.g ? " tl-g" : r.k ? " tl-k" : ""}${r.zij ? " tl-zij" : ""}${r.lijn ? ` tl-${r.lijn}` : ""}`);
    const vak = maak("div"), ins = maak("div", "tl-in");
    const erbij = [];
    if (r.k) ins.append(maak("div", "tl-tekst", r.naam));
    else {
      const as = maak("div", "tl-as");
      ins.append(maak("div", "tl-jaar", r.jaar), as);
      if (r.g) ins.append(maak("div", "tl-tekst", r.naam));
      else {
        as.append(maak("i"));
        const kaart = maak("div", "tl-kaart");
        if (r.gen) kaart.append(maak("span", "tl-gen", `generatie ${r.gen}`));
        kaart.append(maak("div", "tl-naam", r.naam), maak("div", "tl-rol", r.rol));
        if (r.leven) kaart.append(maak("div", "tl-rol", r.leven));
        for (const [id, tekst] of r.erbij) { const x = maak("div", "tl-erbij", tekst); erbij.push([`${r.id}.${id}`, x]); kaart.append(x); }
        ins.append(kaart);
      }
    }
    vak.append(ins); el.append(vak); baan.append(el);
    return { ...r, el, erbij };
  });

  // de woorden in de tekst markeren waarbij iets verschijnt
  const alineas = [...lees.querySelectorAll(":scope > :is(p,h2), :scope > ul > li")];
  const momenten = [];
  alineas.forEach((blok, i) => {
    const tekst = blok.textContent;
    const hier = data.momenten.filter((m) => m[0] === i).map(([, woorden, doel]) => ({ woorden, doel, plek: tekst.indexOf(woorden) })).filter((m) => m.plek >= 0).sort((a, b) => a.plek - b.plek);
    const delen = [];
    let vanaf = 0;
    for (const m of hier) {
      const overlapt = m.plek < vanaf;
      let el = momenten.at(-1)?.el;
      if (!overlapt) { delen.push(tekst.slice(vanaf, m.plek)); el = maak("span", "tl-woord", m.woorden); delen.push(el); vanaf = m.plek + m.woorden.length; }
      momenten.push({ el, doel: m.doel, blok, i, plek: m.plek });
    }
    if (hier.length) blok.replaceChildren(...delen, tekst.slice(vanaf));
  });
  const slot = maak("div", "tl-slot");
  lees.after(slot);
  momenten.push({ el: slot, doel: "einde", i: alineas.length, plek: 0 });

  let stand = -1, wacht = [];
  function toon(n) {
    if (n === stand) return;
    stand = n;
    const aan = new Set(momenten.slice(0, n).map((m) => m.doel));
    const alles = aan.has("einde");
    for (const d of [...aan]) aan.add(d.split(".")[0]);
    const genoemd = new Set(momenten.map((m) => m.doel.split(".")[0]));
    // wat niet bij een woord hoort, verschijnt samen met wat erna komt
    let erna = false;
    for (let i = rijen.length - 1; i >= 0; i--) {
      const r = rijen[i];
      r.zichtbaar = alles || aan.has(r.id) || ((r.stil || r.k || !genoemd.has(r.id)) && erna);
      if (!r.g && !r.k) erna ||= r.zichtbaar;
      r.el.classList.toggle("tl-aan", r.zichtbaar);
      for (const [id, x] of r.erbij) x.classList.toggle("tl-aan", alles || aan.has(id) || (r.zichtbaar && !momenten.some((m) => m.doel === id)));
    }
    momenten.forEach((m, i) => { m.el.classList.toggle("tl-aan", i < n); m.el.classList.toggle("tl-nu", i === n - 1 && m.doel !== "einde"); });
    const doel = n ? momenten[n - 1].doel.split(".")[0] : "";
    const rij = doel === "einde" ? rijen.filter((r) => r.zichtbaar).at(-1) : rijen.find((r) => r.id === doel);
    for (const r of rijen) r.el.classList.toggle("tl-nu", r === rij && doel !== "einde");
    wacht.forEach(clearTimeout);
    const schuif = () => baan.scrollTo({ top: rij ? Math.max(0, rij.el.offsetTop + rij.el.offsetHeight - baan.clientHeight + 16) : 0, behavior: rustig() ? "auto" : "smooth" });
    wacht = [setTimeout(schuif, 120), setTimeout(schuif, 780)]; // nog eens na het uitklappen
  }

  // meebewegen met scrollen: alles boven de leeslijn is verschenen
  let spreekt = false;
  const bijScroll = () => {
    if (spreekt) return;
    // nog niet gescrold: nog geen namen. Daarna zakt de leeslijn mee vanaf het begin van de tekst.
    if (scrollY <= 0) return toon(0);
    const begin = lees.getBoundingClientRect().top + scrollY;
    const lijn = Math.min(begin + scrollY, innerHeight * (matchMedia("(max-width:860px)").matches ? 0.75 : 0.65));
    const onderaan = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let n = 0;
    momenten.forEach((m, i) => { if (m.el.getBoundingClientRect().top < lijn || (onderaan && m.doel !== "einde")) n = i + 1; });
    if (onderaan || slot.getBoundingClientRect().top < lijn) n = momenten.length;
    toon(n);
  };

  // meebewegen met de stem: pauzes in de opname leggen de zinseinden vast
  const gewicht = (t) => t.length + (t.match(/\d{4}/g)?.length ?? 0) * 18;
  function tijdVan(tekst, duur, stiltes) {
    const totaal = gewicht(tekst), ankers = [[0, 0]];
    let vrij = stiltes;
    for (const m of tekst.matchAll(/[.!?]["”]?\s+/g)) {
      const t = m.index + m[0].length, gok = (duur * gewicht(tekst.slice(0, t))) / totaal;
      const maat = ([a, e]) => Math.abs(e - gok) - (e - a) * 2;
      const stil = vrij.filter(([, e]) => Math.abs(e - gok) < 3).sort((a, b) => maat(a) - maat(b))[0];
      if (stil) { ankers.push([t, stil[1]]); vrij = vrij.filter(([a]) => a > stil[1]); }
    }
    ankers.push([tekst.length, duur]);
    return (plek) => {
      let i = 1;
      while (i < ankers.length - 1 && ankers[i][0] <= plek) i++;
      const [a, ta] = ankers[i - 1], [b, tb] = ankers[i];
      return ta + ((tb - ta) * gewicht(tekst.slice(a, plek))) / Math.max(1, gewicht(tekst.slice(a, b)));
    };
  }
  const bijStem = ({ detail }) => {
    if (detail.stop) { spreekt = false; return; }
    spreekt = true;
    if (detail.einde) { toon(momenten.length); spreekt = false; return; }
    const i = alineas.indexOf(detail.blok);
    if (i < 0) return;
    const tekst = alineas[i].textContent;
    let voorbij;
    if (detail.duur) {
      const opname = data.klok[detail.naam];
      const klopt = opname && Math.abs(opname[0] - detail.duur) < 0.4;
      const tijd = tijdVan(tekst, detail.duur, klopt ? opname[1] : []);
      voorbij = (m) => tijd(m.plek) <= detail.tijd + 0.25;
    } else voorbij = (m) => m.plek <= tekst.length * detail.deel;
    let n = momenten.findIndex((m) => m.i > i || (m.i === i && !voorbij(m)));
    if (n < 0) n = momenten.length;
    if (n === stand) return;
    toon(n);
    const woord = momenten[n - 1]?.el.getBoundingClientRect();
    if (woord && momenten[n - 1].i === i && woord.bottom > innerHeight * 0.85) scrollBy({ top: woord.top - innerHeight * 0.55, behavior: rustig() ? "auto" : "smooth" });
  };

  const bij = () => requestAnimationFrame(bijScroll);
  addEventListener("scroll", bij, { passive: true });
  addEventListener("resize", bij);
  document.addEventListener("voorlees", bijStem);
  addEventListener("hashchange", () => {
    removeEventListener("scroll", bij);
    removeEventListener("resize", bij);
    document.removeEventListener("voorlees", bijStem);
  }, { once: true });
  bijScroll();
}
const TIJDLIJN = {"De ruiter en zijn kinderen":{"vanaf":"D35","rijen":[{"id":"D132","jaar":"1726","naam":"Adam Kaltenbach","rol":"soldaat, later ‘ruiter’","leven":"waarschijnlijk begraven 1754","zij":0,"gen":0,"erbij":[["br","getrouwd met Hendrina Brouwers"],["graf","begraven december 1754 in Hoorn"]]},{"id":"D131","jaar":"1737","naam":"Pieter Lambertus","rol":"zoon van Adam en Hendrina","leven":"gedoopt 1737","zij":0,"gen":0,"erbij":[["piet","1756: trouwt Pietertje Hermans"]],"lijn":"z"},{"id":"zus","jaar":"1777","naam":"Alida en Jacoba","rol":"zussen van Pieter Lambertus","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"D62","jaar":"1764","naam":"Jacob Kaltenbach","rol":"zoon van Pieter Lambertus","leven":"gedoopt 1764 · † 1828","zij":0,"gen":0,"erbij":[["mulder","1787: trouwt Trijntje Mulder"]],"lijn":"z"},{"id":"D35","jaar":"1793","naam":"Hendrina","rol":"dochter van Jacob en Trijntje","leven":"waarschijnlijk gedoopt 1793 · † 1864","zij":0,"gen":0,"erbij":[["swart","1812: trouwt Pieter Swart"]],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D17","jaar":"1815","naam":"Trijntje Swart","rol":"dochter van Hendrina Kaltenbag","leven":"geboren 1815 · † 1888","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D8","jaar":"1853","naam":"Petrus de Graaff","rol":"zoon van Trijntje Swart","leven":"geboren 1853 · † 1910","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"zoon van Petrus de Graaff","leven":"geboren 1880 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Pieter Lambertus Kaltenbach","D131"],[0,"zijn zus Alida","zus"],[0,"Adam Caltenbach","D132"],[0,"Hendrina Brouwers","D132.br"],[1,"november 1726","D132"],[2,"december 1754","D132.graf"],[2,"Pieter Lambertus","D131"],[2,"Pietertje Hermans","D131.piet"],[2,"Jacob werd geboren","D62"],[2,"Trijntje Mulder","D62.mulder"],[2,"Hun dochter Hendrina","D35"],[2,"Pieter Swart","D35.swart"],[3,"Jacob werd weduwnaar","D62"],[3,"de ruiter","D132"]],"klok":{"daf4a8347cd08518":[25.55,[[8.1,8.42],[10.99,11.79],[19.68,20.64],[23.18,23.7]]],"e89f4ddfe2ba8493":[51.57,[[1.41,2.02],[5.66,6.34],[9.93,10.6],[15.71,16.12],[18.64,19.12],[20.11,20.63],[24.64,25.09],[28.28,28.6],[29.93,30.67],[33.62,33.91],[36.44,37.06],[37.57,38.17],[42.39,43.05],[45.23,45.73]]],"d65d65d730701669":[47.31,[[4.29,4.82],[9.65,9.98],[11.43,12.05],[17.86,18.49],[19.67,20.03],[21.66,21.95],[23.74,24.55],[25.14,25.72],[27.48,28.44],[31.8,32.27],[38.08,38.6]]],"43d070e1d953f44d":[17.01,[[3.42,3.71],[5.5,6.21],[9.07,9.64],[12.3,12.88]]],"ad891f0da37f609e":[11.47,[[1.16,1.72],[3.02,3.44],[4.71,5.3],[9.95,10.39]]]}},"Katholiek Hoorn":{"vanaf":"D56","rijen":[{"id":"prot","jaar":"1573","naam":"Hoorn officieel protestant","g":1,"stil":0},{"id":"D72","jaar":"1749","naam":"Dirk de Graaff","rol":"vader van Jan","leven":"geboren ca. 1720 · † waarschijnlijk 1792","zij":0,"gen":0,"erbij":[["tros","1749: ondertrouw met Borbertje Tros"]]},{"id":"D74","jaar":"1753","naam":"Cornelis de Wit","rol":"vader van Grietje; weduwnaar","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"D75","jaar":"1753","naam":"Dirkje Lensing","rol":"moeder van Grietje, uit Zwolle","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"D73","jaar":"1754","naam":"Grietje van der Horst","rol":"moeder van Jan","leven":"begraven 1795","zij":0,"gen":0,"erbij":[["graf","begraven januari 1795"]]},{"id":"D56","jaar":"1754","naam":"Jan de Graaff","rol":"zoon van Dirk en Grietje","leven":"gedoopt 1754 · begraven 1809","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"D57","jaar":"1760","naam":"Grietje de Wit","rol":"dochter van Cornelis en Dirkje","leven":"gedoopt 1760","zij":0,"gen":0,"erbij":[["trouw","1787: trouwt Jan"]]},{"id":"pruis","jaar":"1787","naam":"Pruisisch leger valt binnen","g":1,"stil":0,"lijn":"z"},{"id":"D32","jaar":"1787","naam":"Dirk","rol":"zoon van Jan en Grietje","leven":"gedoopt 1787 · † 1830","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D16","jaar":"1826","naam":"Jacob de Graaff","rol":"zoon van Dirk de Graaff","leven":"geboren 1826 · † 1892","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D8","jaar":"1853","naam":"Petrus de Graaff","rol":"zoon van Jacob de Graaff","leven":"geboren 1853 · † 1910","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"zoon van Petrus de Graaff","leven":"geboren 1880 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Jan de Graaff","D56"],[0,"Grietje de Wit","D57"],[0,"Dirk de Graaff","D72"],[0,"11 februari","D57.trouw"],[1,"13 september 1787","pruis"],[1,"zoon Dirk","D32"],[3,"Sinds 1573","prot"],[4,"Cornelis de Wit","D74"],[4,"Dirkje Lensing","D75"],[4,"Grietje, gedoopt","D57"],[5,"Jans vader Dirk","D72"],[5,"Borbertje Cornelis Tros","D72.tros"],[5,"Grietje Jans van der Horst","D73"],[5,"Jan wordt gedoopt","D56"],[5,"januari 1795","D73.graf"]],"klok":{"745c095da927e946":[32.84,[[2.79,3.05],[7.84,8.54],[10.27,11.22],[15.45,15.73],[17.36,17.96],[20.94,21.52],[24.28,24.77],[26.84,27.42],[30.18,30.5]]],"540dfdd19f9f6a8d":[46.11,[[1.6,2.06],[6.06,6.61],[11.91,12.6],[14.9,15.2],[17.47,18.14],[21.11,21.42],[24.23,24.93],[26.63,26.99],[29.01,29.31],[32.38,32.88],[38,38.44],[40.31,40.6],[42.15,42.61]]],"6248ddfa4d28fb15":[29.15,[[5.29,5.99],[7.53,8.19],[10.14,10.4],[12.01,12.58],[16.38,16.92],[20.95,21.55]]],"6dceb377ace99479":[29.65,[[4.02,4.7],[10.08,10.81],[16.3,17.02],[24.29,25.07]]],"8235dc9ff35e98cb":[40.12,[[2.18,2.54],[4.15,4.9],[10.02,10.59],[14.01,14.59],[17.06,17.32],[18.64,19.25],[21.68,22.12],[23.78,24.24],[28.11,28.91],[34.99,35.51],[38.93,39.25]]],"ca5cb27297a31435":[70.53,[[2.54,3.25],[9.93,10.46],[14.07,14.37],[17.25,17.83],[21.87,22.7],[24.87,25.16],[26.93,27.82],[32.63,33.41],[37.03,37.66],[38.16,38.57],[38.57,38.87],[42.16,43.03],[45.86,46.28],[50.68,51.06],[52.29,52.64],[53.91,54.39],[58.5,58.81],[59.95,60.29],[61.51,62.04],[65.63,65.96],[68.25,68.76]]]}},"De tapper van Grootebroek":{"vanaf":"D64","rijen":[{"id":"D92","jaar":"1759","naam":"Pieter Deen","rol":"vader van Volkert","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"D93","jaar":"1760","naam":"Mijnoutje Buurman","rol":"moeder van Volkert","leven":"† juli 1770","zij":0,"gen":0,"erbij":[]},{"id":"D95","jaar":"1761","naam":"Jan Sijm","rol":"vader van Marijtje; landbouwer","leven":"geboren ca. 1740 · † 1822","zij":0,"gen":0,"erbij":[]},{"id":"D64","jaar":"1761","naam":"Volkert Deen","rol":"zoon van Pieter en Mijnoutje; tapper","leven":"gedoopt 1761 · † 1812","zij":0,"gen":0,"erbij":[["bode","1804: waarschijnlijk gerechtsbode"],["dood","† 29 juni 1812"]]},{"id":"D65","jaar":"1765","naam":"Marijtje Sijm","rol":"dochter van Jan Sijm","leven":"geboren ca. 1765 · † 1843","zij":0,"gen":0,"erbij":[["trouw","1793: trouwt Volkert"],["kaptein","later getrouwd met Pieter Kaptein"]]},{"id":"frans","jaar":"1810","naam":"Holland hoort bij Frankrijk","g":1,"stil":0,"lijn":"z"},{"id":"rus","jaar":"1812","naam":"Napoleon trekt Rusland in","g":1,"stil":0,"lijn":"z"},{"id":"pieter","jaar":"1813","naam":"Pieter","rol":"zoon van Volkert en Marijtje; broodbakker","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D40","jaar":"1794","naam":"Pieter Deen","rol":"zoon van Volkert Deen","leven":"gedoopt 1794 · † 1860","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D20","jaar":"1817","naam":"Volkert Deen","rol":"zoon van Pieter Deen","leven":"geboren waarschijnlijk 1817 · † 1870","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D10","jaar":"1846","naam":"Jan Deen","rol":"zoon van Volkert Deen","leven":"geboren 1846 · † 1922","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D5","jaar":"1879","naam":"Maria Deen","rol":"dochter van Jan Deen","leven":"geboren 1879 · † 1922","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Maria Deen","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"29 juni 1812","D64.dood"],[0,"Volkert Deen","D64"],[0,"Marijtje Sijm","D65"],[1,"Sinds 1810","frans"],[1,"Rusland","rus"],[2,"Pieter Deen","D92"],[2,"Mijnoutje Volkers Buurman","D93"],[2,"Jan Pietersz Sijm","D95"],[3,"in 1793","D65.trouw"],[3,"gerechtsbode","D64.bode"],[4,"Pieter Kaptein","D65.kaptein"],[4,"Haar zoon Pieter","pieter"]],"klok":{"efe6360594a43e35":[24.03,[[4.22,4.6],[9.36,9.75],[10.99,12.02],[14.04,14.65],[17.23,17.76],[19.44,19.78],[22.48,22.9]]],"a7f675b81d0a4d60":[33.8,[[1.72,2.22],[5.94,6.42],[8.47,8.87],[16.12,16.59],[19.08,19.6],[23.79,24.27],[28.58,28.93],[31.23,31.7],[33.51,33.76]]],"4734dddc733e842b":[63.63,[[8.34,8.91],[15.14,16.02],[19.03,19.57],[20.91,21.46],[25.65,26.12],[31.78,32.12],[33.42,34.42],[36.62,37.02],[37.63,37.93],[38.98,39.53],[44.08,44.54],[45.12,45.45],[46.74,47.23],[50.62,51.02],[56.02,56.36],[57.9,58.51],[60.15,60.42]]],"05d934fe35fc993e":[14.52,[[5.1,5.75],[11.18,11.86]]],"61c1026a672b52af":[40.59,[[3.56,4.08],[8.2,8.92],[10.78,11.07],[15.44,16.19],[18.08,18.9],[22.61,22.9],[24.17,24.47],[26.37,26.79],[27.61,28.31],[28.8,29.41],[32.65,33.3],[35.75,36.35],[38.08,38.39]]]}},"De matroos uit Hoorn":{"vanaf":"D33","rijen":[{"id":"D140","jaar":"1785","naam":"Sytje de Leeuw","rol":"waarschijnlijk moeder van Pieter en Andries","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"D58","jaar":"1756","naam":"Pieter de Wit","rol":"matroos","leven":"gedoopt 1756 · † 1789","zij":0,"gen":0,"erbij":[["schip","1785: op de Vrouwe Catharina Johanna"],["bat","mei 1786: in Batavia"],["dood","† 23 januari 1789 in Semarang"]],"lijn":"w"},{"id":"D59","jaar":"1783","naam":"Antje Tjeers Fijkes","rol":"vrouw van Pieter","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"D33","jaar":"1783","naam":"Sijtje de Wit","rol":"dochter van Pieter en Antje","leven":"gedoopt 1783 · † 1846","zij":0,"gen":0,"erbij":[["dirk","1816: trouwt Dirk de Graaf"]],"lijn":"z"},{"id":"eng","jaar":"1784","naam":"Einde oorlog met Engeland","g":1,"stil":0,"lijn":"z"},{"id":"pietertje","jaar":"1785","naam":"Pietertje","rol":"tweede dochter; werkster","leven":"","zij":1,"gen":0,"erbij":[["schaaf","1818: trouwt Gerrit Schaaf"]],"lijn":"z"},{"id":"andries","jaar":"1785","naam":"Andries de Wit","rol":"waarschijnlijk broer van Pieter","leven":"1787: vermist","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D16","jaar":"1826","naam":"Jacob de Graaff","rol":"zoon van Sijtje de Wit","leven":"geboren 1826 · † 1892","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D8","jaar":"1853","naam":"Petrus de Graaff","rol":"zoon van Jacob de Graaff","leven":"geboren 1853 · † 1910","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"zoon van Petrus de Graaff","leven":"geboren 1880 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Pietertje de Wit","pietertje"],[0,"Pieter de Wit","D58"],[0,"Antje Tjeers","D59"],[1,"oktober 1783","D59"],[1,"dochter Sijtje","D33"],[2,"van 1780 tot 1784","eng"],[2,"Vrouwe Catharina Johanna","D58.schip"],[3,"tweede dochter dopen","pietertje"],[4,"Andries de Wit","andries"],[4,"Sytje Cornelis de Leeuw","D140"],[5,"in Batavia","D58.bat"],[5,"23 januari 1789","D58.dood"],[6,"Sijtje was twee","D33"],[6,"Dirk de Graaf","D33.dirk"],[6,"Gerrit Schaaf","pietertje.schaaf"]],"klok":{"344fea179378ac10":[26.44,[[4.6,4.89],[6.24,6.8],[7.56,8],[10.11,10.55],[11.49,12.1],[15.59,16.02],[17.88,18.2],[20.08,20.61],[22.47,22.9],[24.12,24.53]]],"e654959f7607ca97":[20.69,[[4.09,4.36],[5.44,6.07],[10.03,10.64],[11.39,12.02],[13.79,14.09],[15.01,15.65]]],"682e351aeaab2a4e":[21.89,[[2.27,2.76],[10.33,10.93],[13.21,13.7],[18.37,18.98]]],"47873f3bf3be3a77":[19.96,[[1.9,2.37],[4.53,4.9],[7.03,7.63],[9.8,10.05],[12.23,12.97],[15.84,16.26],[16.71,17.24]]],"328ecbd929cbd951":[13.01,[[1.83,2.34],[4.74,5.06],[5.86,6.18],[7.25,7.81],[11.05,11.36],[12.69,12.96]]],"a1b5446119dd50b9":[37.49,[[4.07,4.82],[6.83,7.46],[10.02,10.31],[12.11,12.74],[15.8,16.46],[18.5,19.08],[22.32,23.03],[27.81,28.22],[31.44,32.1],[34.75,35.26],[37.19,37.44]]],"2564b88eeea42ed4":[18.44,[[1.85,2.42],[5.39,6.09],[11.11,11.62],[15.07,15.53]]],"a6554cfeadba4ce0":[7.71,[[1.08,1.7],[2.91,3.31]]]}},"Schippersknecht en slager":{"vanaf":"D16","rijen":[{"id":"D32","jaar":"1787","naam":"Dirk de Graaf","rol":"vader van Jacob; arbeider","leven":"gedoopt 1787 · † 1830","zij":0,"gen":0,"erbij":[["dood","† 1830, 42 jaar"]]},{"id":"D33","jaar":"1783","naam":"Sijtje de Wit","rol":"moeder van Jacob","leven":"gedoopt 1783 · † 1846","zij":0,"gen":0,"erbij":[]},{"id":"D17","jaar":"1815","naam":"Trijntje Swart","rol":"dochter van metselaar Pieter Swart","leven":"geboren 1815 · † 1888","zij":0,"gen":0,"erbij":[["dood","† 1888"]]},{"id":"tambora","jaar":"1815","naam":"Vulkaan Tambora barst uit","g":1,"stil":0},{"id":"g18164","jaar":"1816","naam":"Jaar zonder zomer","g":1,"stil":1},{"id":"D16","jaar":"1826","naam":"Jacob de Graaff","rol":"zoon van Dirk en Sijtje","leven":"geboren 1826 · † 1892","zij":0,"gen":0,"erbij":[["trouw","1845: trouwt Trijntje"],["werk","schippersknecht, later slager en koopman"],["dood","† 28 april 1892"]]},{"id":"petrus","jaar":"1853","naam":"Petrus","rol":"zoon van Jacob en Trijntje","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D8","jaar":"1853","naam":"Petrus de Graaff","rol":"zoon van Jacob de Graaff","leven":"geboren 1853 · † 1910","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"zoon van Petrus de Graaff","leven":"geboren 1880 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Jacob de Graaff","D16"],[0,"Trijntje Swart","D17"],[0,"zijn moeder en de bruid","D33"],[2,"Dirk de Graaf","D32"],[2,"Sijtje de Wit","D33"],[2,"Tambora","tambora"],[2,"zoon Jacob geboren","D16"],[2,"In 1830","D32.dood"],[3,"Later is Jacob slager","D16.werk"],[3,"Trijntje sterft","D17.dood"],[3,"28 april 1892","D16.dood"],[3,"Zijn zoon Petrus","petrus"]],"klok":{"9c7a90488a2effd0":[38.77,[[7.84,8.58],[11.24,12.14],[15.15,15.77],[18.58,19.11],[21.22,22.1],[25.33,26],[29.34,30.24],[33.36,34.05]]],"f6cf3238b2b8a7f8":[27.09,[[4.04,4.73],[7.87,8.62],[13.87,14.23],[17.23,17.94],[24.03,24.42]]],"ddba7d043466e26c":[54.83,[[1.96,2.53],[8.66,9.17],[13.26,13.72],[16.29,16.87],[18.78,19.14],[22.4,23.13],[25.52,25.92],[33.29,33.8],[38.9,39.6],[43.74,44.36],[48.57,49.09],[51.28,51.58],[52.73,53.35]]],"762efe5fb7eb74eb":[28.29,[[3.9,4.5],[7.11,7.41],[8.84,9.41],[13.28,13.61],[15.8,16.37],[19.84,20.34],[22.73,23.31],[24.5,24.93]]]}},"Een weduwe in Veenhuizen":{"vanaf":"D19","rijen":[{"id":"D39","jaar":"1783","naam":"Geertje Bakker","rol":"weduwe van Jacob Laan","leven":"geboren ca. 1783 · † 1846","zij":0,"gen":0,"erbij":[["oms","27 november 1845: in de Ommerschans"],["dood","† 20 maart 1846 in Veenhuizen"]]},{"id":"mvw","jaar":"1818","naam":"Maatschappij van Weldadigheid opgericht","g":1,"stil":0},{"id":"gest","jaar":"1823","naam":"Gestichten in Veenhuizen","g":1,"stil":0},{"id":"D18","jaar":"1818","naam":"Cornelis Halfweeg","rol":"man van Keetje; metselaarsknecht","leven":"geboren waarschijnlijk 1818","zij":0,"gen":0,"erbij":[["vier","vier keer in de kolonie, tot 1858"]]},{"id":"D19","jaar":"1821","naam":"Keetje Laan","rol":"dochter van Geertje","leven":"geboren 1821 · † 1888","zij":0,"gen":0,"erbij":[["trouw","juli 1845: trouwt Cornelis"]]},{"id":"jansje","jaar":"1843","naam":"Jansje Laan","rol":"dochtertje van Keetje","leven":"geboren december 1843","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"aard","jaar":"1845","naam":"Aardappelziekte","g":1,"stil":0,"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D9","jaar":"1850","naam":"Cornelia Halfweeg","rol":"dochter van Cornelia Laan","leven":"geboren 1850 · † 1913","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"zoon van Cornelia Halfweeg","leven":"geboren 1880 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Geertje Bakker","D39"],[0,"haar dochter Keetje","D19"],[0,"Cornelis Halfweeg","D18"],[0,"juli 1845","D19.trouw"],[1,"In 1818","mvw"],[1,"in 1823","gest"],[1,"aardappelziekte","aard"],[2,"27 november 1845","D39.oms"],[2,"Jansje Laan","jansje"],[2,"20 maart 1846","D39.dood"],[3,"vier keer","D18.vier"]],"klok":{"f6b54f6f6bf32d95":[29.57,[[7.32,7.88],[9.94,10.53],[16.78,17.14],[18.68,19.39],[25.82,26.42],[28.22,28.67]]],"c1018bf1c9a43080":[57.47,[[2.1,2.59],[8.41,9.04],[14.76,15.35],[19.04,19.3],[20.66,21.08],[23.41,23.98],[27.44,27.96],[29.76,30.37],[31.26,31.51],[32.58,33.23],[40.93,41.69],[47.98,48.34],[51.46,51.96]]],"d46ee4ef2e26637f":[57.23,[[2.67,3.38],[6.3,6.58],[9.69,10.25],[13.26,13.83],[16.59,16.86],[18.47,18.76],[19.52,20.16],[22.28,22.97],[24.93,25.25],[26.3,26.87],[28.35,28.86],[29.38,29.83],[30.28,30.95],[34.93,35.4],[39.75,40.03],[41.17,41.64],[43.82,44.34],[47.47,48.04],[50.45,51.02],[51.52,51.85],[54.43,54.74]]],"c3378917aecd095d":[65.49,[[2.11,2.49],[3.66,4.12],[6.5,6.76],[9.99,10.28],[13.63,13.91],[18,18.52],[21.59,22.08],[25.74,26.19],[27.65,27.94],[32.46,32.96],[41.66,42.13],[45.46,46.15],[51.94,52.45],[53.76,54.03],[55.37,55.98],[56.5,56.97],[59.16,59.71],[63.46,63.89]]]}},"De soldaat die ruilde":{"vanaf":"D8","rijen":[{"id":"D16","jaar":"1826","naam":"Jacob","rol":"vader van Petrus","leven":"geboren 1826 · † 1892","zij":0,"gen":0,"erbij":[]},{"id":"D17","jaar":"1815","naam":"Trijntje","rol":"moeder van Petrus","leven":"geboren 1815 · † 1888","zij":0,"gen":0,"erbij":[]},{"id":"D9","jaar":"1850","naam":"Cornelia Halfweeg","rol":"dochter van een metselaar","leven":"geboren 1850 · † 1913","zij":0,"gen":0,"erbij":[["trouw","1876: trouwt Petrus"],["dood","† maart 1913"]]},{"id":"D8","jaar":"1853","naam":"Petrus de Graaf","rol":"enige zoon van Jacob en Trijntje","leven":"geboren 1853 · † 1910","zij":0,"gen":0,"erbij":[["leger","1873: in het leger voor Cornelis Karmelk"],["werk","sjouwer, arbeider, koopman"],["dood","† 13 september 1910"]]},{"id":"jacobus","jaar":"1878","naam":"Jacobus","rol":"eerste kind","leven":"leeft vier maanden","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus","rol":"zoon van Petrus en Cornelia","leven":"geboren 1880 · † 1960","zij":0,"gen":0,"erbij":[["trouw","1904: getrouwd, dan koopman"]],"lijn":"z"},{"id":"corn","jaar":"1882","naam":"Cornelis","rol":"zoon","leven":"† 3 december 1918","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"zeil","jaar":"1886","naam":"Petrus (jr.)","rol":"jongste; zeilmaker en zadelmaker","leven":"1886–1957","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"plv","jaar":"1898","naam":"Vervanging in het leger afgeschaft","g":1,"stil":0,"lijn":"z"},{"id":"griep","jaar":"1918","naam":"Spaanse griep","g":1,"stil":0,"lijn":"z"},{"id":"cat","jaar":"1902","naam":"Cornelia Catharina","rol":"dochter; trouwt Bartholomeus Otte","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Petrus de Graaf","D8"],[0,"Cornelis Karmelk","D8.leger"],[0,"Pas in 1898","plv"],[0,"Cornelia Halfweeg","D9"],[1,"9 juli 1853","D8"],[1,"Jacob","D16"],[1,"Trijntje","D17"],[2,"De oudste, Jacobus","jacobus"],[2,"Zoon Cornelis","corn"],[2,"Spaanse griep","griep"],[2,"De jongste, Petrus","zeil"],[2,"Cornelia Catharina","cat"],[3,"Jacobus Petrus","D4"],[3,"13 september 1910","D8.dood"],[3,"Cornelia sterft","D9.dood"]],"klok":{"326a08c4daaabe90":[57,[[6.09,6.73],[7.63,7.96],[9.3,9.58],[11.28,12.02],[13.1,13.44],[15.45,16.08],[16.56,17.02],[23.91,24.2],[26.83,27.16],[28.48,29.16],[32.06,32.36],[34.5,35.19],[36.35,36.66],[39.05,39.72],[42.52,43.3],[45.93,46.36],[54.82,55.35]]],"7880b3a989b9b2bf":[34.12,[[3.66,3.93],[5.83,6.44],[8.1,8.77],[10.9,11.36],[15.93,16.39],[20.6,21.27],[26.13,26.64],[28.49,28.95],[32.03,32.38]]],"41b96478928578b5":[49.48,[[1.33,1.81],[6.8,7.4],[11,11.33],[13.54,14.1],[16.13,16.52],[19.81,20.38],[25.4,25.95],[28.52,29.1],[29.63,30.13],[31.7,32.06],[33.04,33.69],[38.99,39.47],[43.33,43.88]]],"6b6fcee9e44c9ce6":[22.05,[[3.04,3.62],[7.26,7.58],[8.43,9],[11.97,12.26],[13.66,14.1],[17.41,17.94],[20.89,21.28]]]}},"Kooplieden uit West-Friesland":{"vanaf":"D4","rijen":[{"id":"D20","jaar":"1817","naam":"Volkert Deen","rol":"broodbakker in Grootebroek","leven":"geboren waarschijnlijk 1817 · † 1870","zij":0,"gen":0,"erbij":[["dood","† december 1870 in Obdam"]]},{"id":"D21","jaar":"1816","naam":"Teetje Blokker","rol":"getrouwd met Volkert in 1840","leven":"geboren ca. 1816 · † 1870","zij":0,"gen":0,"erbij":[["dood","† december 1870"]]},{"id":"D10","jaar":"1846","naam":"Jan Deen","rol":"zoon van Volkert en Teetje; kramer","leven":"geboren 1846 · † 1922","zij":0,"gen":0,"erbij":[["dood","† mei 1922"]],"lijn":"z"},{"id":"D11","jaar":"1871","naam":"Hendrika Brugman","rol":"trouwt in 1871 met Jan","leven":"geboren waarschijnlijk 1842 · † 1891","zij":0,"gen":0,"erbij":[["dood","† 1891 in Opmeer"]]},{"id":"D5","jaar":"1879","naam":"Maria Deen","rol":"dochter van Jan en Hendrika","leven":"geboren 1879 · † 1922","zij":0,"gen":0,"erbij":[["dood","† 1 september 1922"]],"lijn":"z"},{"id":"D4","jaar":"1880","naam":"Jacobus Petrus de Graaff","rol":"koopman; trouwt in 1904 met Maria","leven":"geboren 1880 · † 1960","zij":0,"gen":0,"erbij":[["dood","† 8 december 1960"]]},{"id":"hendrik","jaar":"1909","naam":"Hendrik","rol":"zoontje","leven":"† 1909 als baby","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"meisjes","jaar":"1938","naam":"Hendrika en Cornelia","rol":"dochters; trouwen in 1938 en 1944","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"zoon van Jacobus Petrus de Graaff","leven":"geboren 1907 · † 1967","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Volkert Deen","D20"],[0,"Teetje Blokker","D21"],[0,"december 1870","D20.dood"],[0,"ruim drie weken","D21.dood"],[2,"Hun zoon Jan Deen","D10"],[2,"Hendrika Brugman","D11"],[2,"dochter Maria","D5"],[2,"al in 1891","D11.dood"],[2,"mei 1922","D10.dood"],[3,"1 september 1922","D5.dood"],[4,"Jacobus Petrus de Graaff","D4"],[4,"Hendrik stierf","hendrik"],[5,"8 december 1960","D4.dood"],[6,"Hendrika in 1938","meisjes"]],"klok":{"a235a72a05734f76":[17.32,[[3.75,4.33],[8.44,9.09],[12.9,13.23],[14.76,15.22]]],"621f494d56d15033":[29.88,[[6.77,7.23],[8.3,8.83],[11.32,11.89],[15.71,16.2],[20.4,21.35],[23.73,24.14],[26.68,27.08]]],"137a138f9b5188bf":[36.36,[[2.72,3.02],[5.28,5.71],[8.25,8.93],[13.48,14.13],[15.45,15.88],[20.81,21.45],[25.31,25.84],[27.2,27.72],[31.62,31.96],[33.38,33.82]]],"22d1edd55dc8b38c":[20.85,[[6.05,6.36],[7.59,8.41],[10.99,11.59],[15.39,16.05]]],"9086ba5423ffd7ea":[18.83,[[4.13,4.43],[7.58,8.19],[10.06,10.46],[12.01,12.36],[13.66,14.09],[15.34,15.76]]],"1817cd67953ff89b":[33.41,[[2.53,3.14],[4.7,5.08],[7.21,7.76],[14.91,15.59],[18.37,19.07],[25.05,25.32],[26.28,27.04],[27.64,28.26]]],"1b667cbfca238fac":[11.96,[[4.43,4.87],[6.19,6.61],[10.26,10.67]]]}},"Van Brabant en Urk naar Hoorn":{"vanaf":"D7","rijen":[{"id":"chris81","jaar":"1781","naam":"Christiaan Wijs (de oude)","rol":"overgrootvader van Jan Wijs","leven":"","zij":1,"gen":0,"erbij":[]},{"id":"D28","jaar":"1785","naam":"Jan Jansz Mars","rol":"visser van Urk","leven":"gedoopt 1785 · † 1843","zij":0,"gen":0,"erbij":[["vee","1842: in de koloniën"],["dood","† 22 juli 1843 in Veenhuizen"]]},{"id":"D29","jaar":"1828","naam":"Helena Klazes","rol":"winkelierster uit Hindeloopen","leven":"geboren ca. 1800 · † 1847","zij":0,"gen":0,"erbij":[["trouw","1828: trouwt Jan Jansz"]]},{"id":"D14","jaar":"1838","naam":"Jan Mars","rol":"zoon van Jan Jansz en Helena; visser","leven":"geboren 1838 · † 1909","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"D24","jaar":"1810","naam":"Hendrik Wijs","rol":"grootvader van Jan Wijs","leven":"† 1894 in Hoorn","zij":0,"gen":0,"erbij":[]},{"id":"D12","jaar":"1837","naam":"Christiaan Wijs","rol":"vader van Jan Wijs","leven":"geboren 1837 · † 1928","zij":0,"gen":0,"erbij":[["dik","vrouw: Anna Dik"],["dood","† 1928 in Velsen"]],"lijn":"z"},{"id":"D7","jaar":"1879","naam":"Geertje Mars","rol":"dochter van Jan Mars","leven":"geboren waarschijnlijk 1879 · † 1930","zij":0,"gen":0,"erbij":[["trouw","10 november 1910: trouwt Jan Wijs"],["dood","† 1930 in Hoorn"]]},{"id":"D6","jaar":"1881","naam":"Jan Wijs","rol":"zoon van Christiaan en Anna; arbeider","leven":"geboren 1881 · † 1959","zij":0,"gen":0,"erbij":[["gem","1931: gemeentewerkman"]]},{"id":"joh","jaar":"1911","naam":"Johanna","rol":"dochter van Jan en Geertje","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"D3","jaar":"1913","naam":"Teuna Wijs","rol":"dochter van Jan en Geertje","leven":"geboren 1913 · † 1986","zij":0,"gen":0,"erbij":[],"lijn":"z"}],"momenten":[[0,"7 oktober 1828","D29.trouw"],[0,"Jan Jansz Mars","D28"],[0,"Helena Klazes","D29"],[0,"Hun zoon Jan","D14"],[1,"oktober 1842","D28.vee"],[1,"22 juli 1843","D28.dood"],[2,"Zijn dochter Geertje","D7"],[2,"Jan Wijs","D6"],[2,"overgrootvader Christiaan","chris81"],[2,"Hendrik stierf","D24"],[3,"zijn ouders","D12"],[3,"10 november 1910","D7.trouw"],[4,"dochter Johanna","joh"],[5,"dochter Teuna","D3"],[5,"In 1931","D6.gem"],[5,"Christiaan stierf","D12.dood"],[5,"Anna Dik","D12.dik"],[6,"Geertje sterft","D7.dood"]],"klok":{"a69f418583f858c0":[20.19,[[6.8,7.29],[10,10.35],[13.54,14.47],[16.64,17.38]]],"8fbbe7fa1faa4d27":[42.61,[[2.07,2.7],[13.47,14.1],[19.2,19.87],[25.14,25.57],[26.8,27.46],[29,29.39],[30.9,31.63],[33.43,33.96],[38.87,39.48],[40.01,40.5]]],"dd361391846b9c7d":[32.29,[[4.5,4.83],[5.92,6.47],[9.53,9.96],[10.82,11.09],[12.43,12.88],[18.66,19.22],[24.57,25.01],[27.6,28.21]]],"c66ac165e0ac05f5":[37.56,[[2.88,3.4],[10.7,11.28],[17.38,17.89],[20.71,21.37],[23.4,23.87],[27.05,27.67],[33.47,34.1],[35.74,36.05]]],"e3c3fba993c19985":[35.87,[[2.8,3.32],[5.57,6.09],[11.85,12.44],[12.99,13.42],[14.98,15.4],[18.85,19.45],[25.12,25.64],[27.74,28.18],[30.47,30.91],[33.96,34.34]]],"bebc9ff7fcd1b622":[40.75,[[1.89,2.53],[7.91,8.21],[11.8,12.6],[14.22,14.76],[16.63,16.93],[17.81,18.11],[19.17,19.69],[23.12,23.81],[25.55,26.32],[31.38,31.92],[32.47,32.9],[37.36,37.98]]],"b3faebacc008a391":[7.63,[[2.94,3.22],[4.3,4.94]]]}},"Aan de Italiaanse Zeedijk":{"rijen":[{"id":"station","jaar":"1884","naam":"Station Hoorn geopend","g":1,"stil":0},{"id":"D2","jaar":"1907","naam":"Jacob de Graaff","rol":"spoorwegarbeider, later bij de haven","leven":"geboren 1907 · † 1967","zij":0,"gen":0,"erbij":[["dood","† september 1967"]]},{"id":"D3","jaar":"1913","naam":"Teuna Wijs","rol":"trouwt in 1931 met Jacob","leven":"geboren 1913 · † 1986","zij":0,"gen":0,"erbij":[["tweel","tweelingbroer Jan († 1914)"],["dood","† 3 juni 1986"]]},{"id":"dijk","jaar":"1932","naam":"Afsluitdijk gesloten","g":1,"stil":0},{"id":"zee","jaar":"1933","naam":"Aan de Italiaanse Zeedijk","g":1,"stil":0}],"momenten":[[0,"Jacob de Graaff","D2"],[0,"Teuna Wijs","D3"],[1,"20 mei 1884","station"],[1,"28 mei 1932","dijk"],[2,"de Italiaanse Zeedijk (1933)","zee"],[2,"haar broer Jan","D3.tweel"],[3,"september 1967","D2.dood"],[3,"3 juni 1986","D3.dood"]],"klok":{"23f819f5f08a4dc7":[14.84,[[3.88,4.28],[6.03,6.43],[7.54,8.15],[10.1,10.48]]],"ba72675bebdf7e5a":[31.16,[[2.77,3.27],[6.78,7.05],[8.95,9.44],[12.33,12.8],[15.51,15.92],[20.07,20.45],[24.02,24.47],[26.56,27.03],[27.48,27.75],[29.13,29.4],[30.86,31.12]]],"8a38042a7dbd14f0":[30.35,[[4.03,4.81],[8.14,8.73],[12.3,12.86],[16.68,16.96],[19.61,19.89],[21.84,22.82],[24.37,24.88],[27.55,28.16]]],"88f47ab5eabf0079":[22.28,[[2.06,2.74],[10.5,10.83],[12.86,13.43],[15.55,16.17],[18.62,19.11]]]}}}; // app-vorm.py vult dit met tijdlijn-<kant>.json

/** Het kaartje bij een verhaal. */
function kaartje(namen) {
  const hier = namen.filter((x) => PLACES[x]);
  if (!hier.length) return "";
  const la = hier.map((x) => PLACES[x][0]);
  const lo = hier.map((x) => PLACES[x][1]);
  const cy = (Math.min(...la) + Math.max(...la)) / 2;
  const cx = (Math.min(...lo) + Math.max(...lo)) / 2;
  const k = Math.cos(cy * Math.PI / 180);
  let hoog = Math.max((Math.max(...la) - Math.min(...la)) / 2 + 0.2, 0.7);
  let breed = Math.max((Math.max(...lo) - Math.min(...lo)) / 2 + 0.35, 1.1);
  if (breed * k < hoog * 1.25) breed = hoog * 1.25 / k;
  if (hoog < breed * k * 0.62) hoog = breed * k * 0.62;
  const mx = Math.min(Math.max(cx, 2.85 + breed), 9.15 - breed);
  const my = Math.min(Math.max(cy, 50.65 + hoog), 53.75 - hoog);
  const W = 420;
  const { X, Y, H, svg } = ondergrond(my - hoog, mx - breed, my + hoog, mx + breed, W);
  const bezet = [];
  const namenOpKaart = hier.map((x) => {
    const px = X(PLACES[x][1]);
    const py = Y(PLACES[x][0]);
    const lang = x.length * 9 + 4;
    const keuzes = [6, -10, 22, -26, 38, -42].flatMap((dy) => [1, -1].map((kantje) => [px + 11 * kantje, py + dy, kantje > 0 ? "start" : "end"]));
    const vrij = ([tx, ty, a]) => { const x0 = a === "start" ? tx : tx - lang; return x0 > 2 && x0 + lang < W - 2 && !bezet.some((b) => x0 < b[2] && x0 + lang > b[0] && ty - 14 < b[3] && ty > b[1]); };
    const o = keuzes.find(vrij) ?? keuzes[0];
    const x0 = o[2] === "start" ? o[0] : o[0] - lang;
    bezet.push([x0, o[1] - 14, x0 + lang, o[1]]);
    return `<circle class="stip aan" cx="${px}" cy="${py}" r="7"/><text x="${o[0]}" y="${o[1]}" text-anchor="${o[2]}">${esc(x)}</text>`;
  }).join("");
  const lijn = hier.length > 1 ? `<path class="route" d="M${hier.map((x) => `${X(PLACES[x][1])},${Y(PLACES[x][0])}`).join("L")}"/>` : "";
  return `<svg class="kaartje" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kaartje: ${esc(hier.join(", "))}">${svg}${lijn}${namenOpKaart}</svg>`;
}

let streek = 0;
function tekenKaart(alles) {
  let [z, w, n, o] = REGIONS[streek][1] ?? [];
  if (z === undefined) {
    const la = [...alles.keys()].map((x) => PLACES[x][0]);
    const lo = [...alles.keys()].map((x) => PLACES[x][1]);
    [z, n, w, o] = [Math.min(...la) - 0.18, Math.max(...la) + 0.18, Math.min(...lo) - 0.3, Math.max(...lo) + 0.6];
  }
  const nodig = ((n - z) * 1.02) / Math.cos(((z + n) / 2) * Math.PI / 180);
  if (o - w < nodig) { const c = (o + w) / 2; w = c - nodig / 2; o = c + nodig / 2; }
  const hoogte = ((o - w) * Math.cos(((z + n) / 2) * Math.PI / 180)) * 0.72; // niet te plat, anders zie je de omgeving niet
  if (n - z < hoogte) { const c = Math.min(Math.max((n + z) / 2, 50.65 + hoogte / 2), 53.75 - hoogte / 2); z = c - hoogte / 2; n = c + hoogte / 2; }
  const W = 700;
  const { X, Y, H, svg } = ondergrond(z, w, n, o, W);
  // de stamlijn, van vader op zoon
  const route = [];
  for (let p = kant.begin; p; p = p.va) { const x = plaatsIn(p.ruw.b); if (x && route[0] !== x) route.unshift(x); }
  const eind = plaatsIn((kant.begin.ruw.d ?? "").split(",").slice(1).join(","));
  if (eind && route.at(-1) !== eind) route.push(eind);
  const bezet = [];
  const pinnen = [...alles].filter(([x]) => { const [b, l] = PLACES[x]; return b >= z && b <= n && l >= w && l <= o; })
    .sort((a, b) => (b[0] === stand.plaats) - (a[0] === stand.plaats) || b[1].length - a[1].length).map(([x, wie]) => {
      const cx = X(PLACES[x][1]);
      const cy = Y(PLACES[x][0]);
      const r = 5 + Math.min(wie.length, 14) * 0.7;
      const links = cx > W - 130;
      const breed = x.length * 9;
      const vak = [links ? cx - r - breed : cx - r, cy - 13, links ? cx + r : cx + r + 5 + breed, cy + 9];
      const vrij = bezet.every((b) => vak[2] < b[0] || vak[0] > b[2] || vak[3] < b[1] || vak[1] > b[3]);
      if (vrij) bezet.push(vak);
      return `<g class="pin" data-plaats="${esc(x)}"><circle cx="${cx}" cy="${cy}" r="18" fill="transparent"/><circle class="stip${x === stand.plaats ? " aan" : ""}" cx="${cx}" cy="${cy}" r="${r}"/>${vrij ? `<text x="${links ? cx - r - 5 : cx + r + 5}" y="${cy + 6}" text-anchor="${links ? "end" : "start"}">${esc(x)}</text>` : ""}</g>`;
    }).reverse().join("");
  zoek("#land").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Landkaart met de plaatsen van de familie">${svg}${route.length > 1 ? `<path class="route" d="M${route.map((x) => `${X(PLACES[x][1])},${Y(PLACES[x][0])}`).join("L")}"/>` : ""}${pinnen}</svg>`;
  const perMens = new Map();
  for (const e of alles.get(stand.plaats) ?? []) perMens.set(e.p, [...(perMens.get(e.p) ?? []), e]);
  zoek("#plek").innerHTML = `<h2>${esc(stand.plaats)}</h2>${[...perMens].sort((a, b) => opJaar(a[0], b[0])).map(([p, wat]) => regel(kant, p, wat.sort((a, b) => (a.jaar ?? 0) - (b.jaar ?? 0)).map((e) => `${e.wat}${e.jaar ? ` ${e.jaar}` : ""}`).join(", "))).join("")}`;
  for (const knop of document.querySelectorAll(".plaatsen button")) knop.setAttribute("aria-pressed", String(knop.dataset.plaats === stand.plaats));
  for (const knop of document.querySelectorAll("[data-streek]")) knop.setAttribute("aria-pressed", String(Number(knop.dataset.streek) === streek));
}

// ---- waaier: alle voorouders in een halve cirkel

let kleurVan = "ver";
const VER = ["alleen een naam, of een schatting", "1 van de 4 gevonden", "2 van de 4", "3 van de 4", "alle 4 gevonden"];
function waaier(top, titel, intro) {
  const diep = (p) => (p ? 1 + Math.max(diep(p.va), diep(p.mo)) : 0);
  const G = Math.min(diep(top), 9);
  const plek = { 1: top };
  for (let n = 1; n < 2 ** (G - 1); n++) if (plek[n]) { plek[2 * n] = plek[n].va; plek[2 * n + 1] = plek[n].mo; }
  const R = [0, 72, 140, 205, 275, 345, 395, 435, 468, 495];
  const [cx, cy] = [500, 505];
  const f = (v) => v.toFixed(1);
  const pt = (r, a) => `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  let uit = "";
  for (let g = 1; g <= G; g++) {
    const N = 2 ** (g - 1);
    const [r0, r1] = [R[g - 1], R[g]];
    for (let i = 0; i < N; i++) {
      const p = plek[N + i];
      const a0 = Math.PI + Math.PI * i / N;
      const a1 = Math.PI + Math.PI * (i + 1) / N;
      const am = (a0 + a1) / 2;
      const d = g === 1 ? `M${cx - r1},${cy}A${r1},${r1} 0 0 1 ${cx + r1},${cy}Z` : `M${pt(r1, a0)}A${r1},${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0},${r0} 0 0 0 ${pt(r0, a0)}Z`;
      if (!p) { uit += `<path class="x" d="${d}"><title>Nog niet gevonden</title></path>`; continue; }
      const u = p.levend ? null : uitgezocht(p);
      const kort = p.naam.replace(/\s*\(.*?\)/, "");
      const [eerste, ...rest] = kort.split(" ");
      const x = f(cx + (r0 + r1) / 2 * Math.cos(am));
      const y = f(cy + (r0 + r1) / 2 * Math.sin(am));
      const graad = am * 180 / Math.PI;
      let tekst = "";
      if (g === 1) tekst = `<text x="${cx}" y="${cy - 34}" text-anchor="middle" font-size="15">${esc(eerste)}</text><text x="${cx}" y="${cy - 15}" text-anchor="middle" font-size="15">${esc(rest.join(" "))}</text>`;
      else if (g <= 3) tekst = `<text transform="translate(${x},${y}) rotate(${f(graad + 90)})" text-anchor="middle" font-size="${g === 2 ? 15 : 13}"><tspan x="0" dy="-2">${esc(eerste)}</tspan><tspan x="0" dy="16">${esc(rest.join(" "))}</tspan></text>`;
      else if (g <= 5) tekst = `<text transform="translate(${x},${y}) rotate(${f(graad < 270 ? graad + 180 : graad)})" text-anchor="middle" dy="4" font-size="${g === 4 ? 13 : 12}">${esc(eerste.length > 11 ? `${eerste.slice(0, 10)}…` : eerste)}</text>`;
      const klas = p.levend ? "x" : kleurVan === "ver" ? `v${u.n}` : `h${p.zeker || "w"}`;
      uit += `<a class="fs" href="#/${kant.id}/kaart/${esc(p.id)}"><title>${esc([p.naam, jaren(p), u && `uitgezocht: ${u.n} van de 4`, u && ZEKERHEID[p.zeker || "w"]].filter(Boolean).join(" · "))}</title><path class="${klas}" d="${d}"/>${tekst}</a>`;
    }
  }
  const ringen = [...new Set([2, 3, 4, 5, G])].filter((g) => g <= G).map((g) => `<text class="ring" x="${f(cx + R[g] + 4)}" y="${cy + 17}" text-anchor="end">${g}</text>`).join("");
  return `<h2>${esc(titel)}</h2>${intro ? `<p>${esc(intro)}</p>` : ""}<div class="waaier"><svg viewBox="0 0 1000 530" role="group" aria-label="Waaier van ${G} generaties">${uit}${ringen}<text class="ring" x="${cx}" y="${cy + 20}" text-anchor="middle">generatie</text></svg></div>`;
}
const waaierSleutel = () => (kleurVan === "ver"
  ? VER.map((t, i) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="v${i}" width="18" height="18" rx="4"/></svg>${t}</li>`).join("")
  : Object.keys(ZEKERHEID).map((c) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="h${c}" width="18" height="18" rx="4"/></svg>${ZEKERHEID[c]}</li>`).join(""));
function tekenWaaiers() {
  zoek("#waaiers").innerHTML = `<div class="stap knoppen"><button type="button" data-kleur="ver" aria-pressed="${kleurVan === "ver"}">Hoe ver uitgezocht</button><button type="button" data-kleur="zeker" aria-pressed="${kleurVan === "zeker"}">Hoe zeker</button></div>
<ul class="sleutel waaier">${waaierSleutel()}</ul>${kleurVan === "ver" ? '<p class="klein">We tellen vier dingen: geboorte of doop, overlijden, beide ouders en een scan van een akte.</p>' : ""}
${waaier(kant.begin, `Vanaf ${kant.begin.naam}`)}${(SIDES[SITE].fans ?? []).map((x) => waaier(op.get(x.root), x.title, x.intro)).join("")}`;
}

/** De generaties, geteld zoals op de rest van de pagina: de ouders van de wortel zijn generatie 1. */
function generaties() {
  const naam = (n) => ["ouder", "grootouders", "overgrootouders", "betovergrootouders"][n - 1] ;
  const eerste = SIDES[SITE].off ?? 0;
  const gezien = new Set();
  const uit = [];
  for (let laag = [kant.begin]; laag.length; laag = [...new Set(laag.flatMap((p) => [p.va, p.mo]))].filter((p) => p && !gezien.has(p))) {
    laag.forEach((p) => gezien.add(p));
    uit.push(laag);
  }
  return uit.map((laag, i) => ({ laag, n: i + 1 + eerste, naam: i + 1 + eerste > 4 ? "" : naam(i + 1 + eerste) }));
}

// ---- schermen

const schermen = {
  lijnen(kant, id) {
    const p = kies(kant, id);
    if (!p) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    const wie = naasten(p);
    const rijen = [...wie].filter(gedateerd).sort(opJaar);
    const kop = `${tabs(kant, p, "lijnen")}<article class="open blad"><div class="kop"><h1 tabindex="-1">${esc(p.naam)}</h1><p>${jaren(p)}</p></div>`;
    if (!rijen.length) return { html: `<div class="vel">${kop}<p class="toe">Van deze familie zijn nog geen jaartallen bekend.</p></article></div>` };
    const t = as(rijen);
    const { stof, kleur, doek } = kleuren(p, wie);
    const stap = t.tot - t.van > 240 ? 40 : 20;
    const streep = [];
    for (let j = t.van; j <= t.tot; j += stap) streep.push(j);
    const zonder = [...wie].filter((q) => !gedateerd(q) && !q.levend);
    const uit = stof(p); // ouders tellen voor de helft, grootouders voor een kwart
    const html = `<div class="vel">${kop}
<div class="vak">${streep.map((j) => `<i class="gl" data-stijl="left:${t.x(j)}%"></i>`).join("")}<i class="nu"></i>
${rijen.map((q) => {
    const x = t.x(vanaf(q));
    const rechts = x > 62;
    return `<a class="r${q === p ? " ik" : ""}" data-wie="${esc(q.id)}" href="#/${kant.id}/${q === p ? "kaart" : "lijnen"}/${esc(q.id)}"><span class="nm" data-stijl="${rechts ? `right:${Math.max(0, 100 - t.x(totEnMet(q)))}%` : `left:${x}%`}"><u>${esc(q.naam)}</u><span class="lt"></span></span><i class="b" data-stijl="left:${x}%;width:${t.x(totEnMet(q)) - x}%;background:${doek(q)}${vaag(q)}"></i>${q === p ? '<i class="st"></i>' : ""}</a>`;
  }).join("")}</div>
<div class="as" aria-hidden="true">${streep.map((j) => `<span data-stijl="left:${t.x(j)}%">${j}</span>`).join("")}</div>
<input type="range" id="jr" min="${t.van}" max="${t.tot}" aria-label="Kies een jaar">
<div class="toen"><div class="jaar" id="jaar"></div><p id="toen"></p><div class="stap"><button type="button" id="eerder">Eerder</button><button type="button" id="later">Later</button></div></div>
${rijen.some(vaag) ? '<p class="klein">Een baan die vervaagt: daar is het jaar niet bekend.</p>' : ""}
${zonder.length ? `<p class="klein">Zonder jaartallen: ${zonder.map((q) => link(kant, `kaart/${esc(q.id)}`, esc(q.naam))).join(", ")}.</p>` : ""}
${uit.length > 1 ? `<h2>${uit.every(([, d]) => d < 0.5) ? "De grootouders" : uit.length === 2 ? "De ouders" : "De ouders en grootouders"} van ${naam1(p)}</h2><p>De kleuren in de balk van ${naam1(p)} horen bij deze mensen.</p>
<div class="stof"><i data-stijl="background:${doek(p)}"></i><ol>${uit.map(([q, d]) => `<li data-stijl="flex:${d} 1 0"><i data-stijl="background:${kleur(q)}"></i>${q ? link(kant, `lijnen/${esc(q.id)}`, esc(q.naam)) : "Onbekend"} <small>${d < 0.5 ? "groot" : ""}${{ m: "vader", v: "moeder" }[q?.geslacht] ?? "ouder"}</small></li>`).join("")}</ol></div>` : ""}</article></div>`;
    return { html, na: () => schuif(kant, p, rijen, t) };
  },
  overzicht(kant, id) {
    const p = kies(kant, id);
    if (!p) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    return { html: `<div class="vel">${tabs(kant, p, "overzicht")}<article class="open blad overzicht"><div class="kop"><h1 tabindex="-1">Overzicht</h1></div><div id="boom"></div></article></div>`, na: () => tekenOverzicht(kant, p) };
  },
  verhalen: (kant) => gewoon(`<h1 tabindex="-1">Verhalen</h1><div class="lijst">${kant.verhalen.map((v) => verhaalkaart(kant, v, "h2")).join("")}</div>`),
  zoeken: (kant) => ({
    ...gewoon(`<h1 tabindex="-1">Zoeken</h1><label class="f"><span>Naam, plaats of beroep</span><input type="search" id="zoek" autocomplete="off"></label><p class="klein" id="aantal" role="status"></p><div class="lijst" id="uit"></div>`),
    na() {
      const alles = [...doden].sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
      const toon = () => {
        stand.zoek = zoek("#zoek").value;
        const woorden = plat(stand.zoek).split(/\s+/).filter(Boolean);
        const gevonden = alles.filter((p) => {
          const tekst = plat([p.naam, p.roepnaam, p.ookbekend, p.geboorteplaats, p.overlijdensplaats, p.beroep, p.geboortejaar, p.sterfjaar].filter(Boolean).join(" "));
          return woorden.every((w) => tekst.includes(w));
        });
        zoek("#aantal").textContent = gevonden.length === 1 ? "1 persoon" : gevonden.length ? `${gevonden.length} personen` : "Niemand gevonden. Probeer een deel van de naam.";
        zoek("#uit").innerHTML = gevonden.map((p) => regel(kant, p, [metRoepnaam(p), p.beroep, [...new Set([p.geboorteplaats, p.overlijdensplaats])].filter(Boolean).join(" en ")].filter(Boolean).join(", "))).join("");
      };
      zoek("#zoek").value = stand.zoek; // zo staat je zoekwoord er nog als je terugkomt
      zoek("#zoek").addEventListener("input", toon);
      toon();
    },
  }),
  akte(kant, scan) {
    const bronnen = kant.bronnen.filter((b) => b.scan === scan && b.p);
    if (!bronnen.length) return schermen.weg(kant);
    const [b] = bronnen;
    const delen = aktedelen(scan);
    return {
      html: `<div class="vel"><article class="open akteblad"><div class="kop"><h1 tabindex="-1">${esc(b.tekst)}</h1></div>
<p class="wie">${esc(b.archief)}${b.link ? ` <a class="lnk" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Bekijk bij het archief</a>` : ""}</p>
<div class="lezen"><div class="links"><div class="schouw" id="schouw" tabindex="0" aria-label="Scan, schuif om te bekijken"><div class="scan"><img src="${beeld(kant, scan, "groot")}" alt="Scan: ${esc(b.tekst)}"><i class="hier" hidden></i></div></div><div class="stap"><button type="button" id="kleiner">Kleiner</button><button type="button" id="groter">Groter</button></div></div>
<div><h2>Lees de akte mee</h2><p class="klein">Tik op een deel, dan zie je waar het op de scan staat. De spelling is die van de akte. Een (?) is lastig te lezen.</p>
<ol class="delen">${delen.map((d, i) => `<li><button type="button" data-deel="${i}" aria-pressed="false"><b>${esc(d.kop)}</b><span>${esc(d.tekst)}</span></button>${d.vertaling ? `<div class="antwoord"><small>In gewoon Nederlands</small><p>${esc(d.vertaling)}</p></div>` : ""}</li>`).join("")}</ol></div></div>
<h2>Gaat over</h2><div class="lijst">${[...new Set(bronnen.map((x) => x.p))].map((p) => regel(kant, p)).join("")}</div></article></div>`,
      na: () => meelezen(delen),
    };
  },
  weg: () => gewoon(`<h1 tabindex="-1">Dit staat er niet</h1><p>Misschien is het verplaatst of klopt de link niet.</p>`),

  start() {
    const oudste = doden.filter((p) => p.geboortejaar).sort(opJaar)[0];
    const [datum] = NIEUWS[0] ?? [];
    const nieuws = NIEUWS.map(([dag, id, tekst]) => `<a class="li" href="#/${kant.id}/kaart/${esc(id)}"><span><b>${esc(op.get(id).naam)}</b><small>${dag === datum ? "" : `${esc(dag)}. `}${esc(tekst)}</small></span></a>`);
    return { html: `<div class="vel"><article class="open gewoon met">${held(`<h1 tabindex="-1">Familie ${esc(kant.familie)}</h1><p>${doden.length} voorouders${oudste ? `, terug tot ${oudste.geboortejaar}` : ""}</p>`)}
<div class="kolom"><div class="begin"><div class="inleiding"><p>Dit is de stamboom van de familie ${esc(kant.familie)}: ${esc(kant.onder.charAt(0).toLowerCase() + kant.onder.slice(1))}.</p><p>Alles is uitgezocht in akten, kerkboeken en kranten. Bij elke voorouder staat waar het vandaan komt en hoe zeker het is.</p></div>
<section class="zo"><h2>Zo werkt het</h2>${uitleg()}</section></div>
<div class="keus">${link(kant, `kaart/${esc(kant.begin.id)}`, `<b>Naar de stamboom</b><small>Begin bij ${esc(kant.begin.naam)}</small>`, "")}${link(kant, `overzicht/${esc(kant.begin.id)}`, "<b>Overzicht</b><small>Ouders, grootouders en verder terug</small>", "")}</div>
<h2>Verhalen</h2><div class="lijst naast">${kant.verhalen.slice(0, 3).map((v) => verhaalkaart(kant, v)).join("")}</div>
<div class="row">${link(kant, "verhalen", "Alle verhalen", "btn o")}</div>
${nieuws.length ? `<section class="nieuw"><h2>Laatst bijgewerkt</h2><p class="klein">Dat was op ${esc(datum)}.</p><div class="lijst">${nieuws.slice(0, 6).join("")}</div>${nieuws.length > 6 ? `<details><summary>Nog ${nieuws.length - 6} meer</summary><div class="lijst">${nieuws.slice(6).join("")}</div></details>` : ""}</section>` : ""}</div></article></div>` };
  },

  kaart(_, id) {
    const p = kies(kant, id);
    if (!p || p.levend) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    const lid = (q) => `<a href="#/${kant.id}/kaart/${esc(q.id)}"><span>${esc(q.naam)}</span> <small>${esc(jaren(q))}</small></a>`;
    const samen = partners(p);
    const groepen = [
      [p.va && p.mo ? "Ouders" : p.va ? "Vader" : "Moeder", [p.va, p.mo].filter(Boolean)],
      [samen.length > 1 ? "Partners" : "Partner", samen],
      [p.kinderen.length > 1 ? "Kinderen" : "Kind", [...p.kinderen].sort(opJaar)],
    ].filter(([, wie]) => wie.length);
    const zeker = { w: "Dit is waarschijnlijk een voorouder. Het bewijs is nog niet rond.", o: "Het is niet zeker dat dit een voorouder is." }[p.zeker];
    const ook = p.ookbekend && (p.ookbekend.startsWith("geboren") ? `${hoofd(p.ookbekend)}.` : `Komt ook voor als ${p.ookbekend}.`);
    const wie = [...naasten(p)].filter(gedateerd).sort(opJaar);
    const lijn = gedateerd(p) && wie.length > 1 ? as(wie) : null;
    const { doek } = kleuren(p, naasten(p));
    const band = verwant(kant, p);
    const onder = jaren(p) && band ? `${jaren(p)}, ${band.charAt(0).toLowerCase()}${band.slice(1)}` : jaren(p) || band;
    const handen = SIGS.filter((s) => s[0] === p.id);
    const open = QUESTIONS.filter((v) => v.ids.includes(p.id));
    return { html: `<div class="vel"><article class="open kaartblad">${held(`<h1 tabindex="-1">${esc(p.naam)}</h1>${onder ? `<p>${esc(onder)}</p>` : ""}`)}
<div class="kolom leven">${tabs(kant, p, "kaart")}
<div class="mid">${levensverhaal(kant, p)}
${zeker ? `<p class="wacht">${zeker}</p>` : ""}
${p.toelichting || ook ? `<div class="toe">${ook ? `<p>${esc(ook)}</p>` : ""}${p.toelichting ? alinea(p.toelichting) : ""}</div>` : ""}</div>
${groepen.length ? `<section class="gezin" aria-label="Familie van ${esc(p.naam)}">${groepen.map(([kop, leden]) => `<div><h2>${kop}</h2>${leden.map(lid).join("")}</div>`).join("")}</section>` : ""}</div>
${beeldenband(p)}
<div class="kolom delen-kaart">
${gegevens(p)}
${open.length ? `<section class="deel"><h2>${open.length > 1 ? "Open vragen" : "Open vraag"}</h2><div class="lijst">${open.map((v) => `<a class="stuk" href="#/${kant.id}/vragen/${QUESTIONS.indexOf(v) + 1}"><h3>${esc(v.q)}</h3><p>${esc(kortom(v.t, 190))}</p></a>`).join("")}</div></section>` : ""}
${handen.length ? `<section class="deel"><h2>${handen.length > 1 ? "Handtekeningen" : "Handtekening"}</h2><div class="handen">${handen.map((s) => handtekening(s)).join("")}</div></section>` : ""}
${p.verhalen.length ? `<section class="deel"><h2>${p.verhalen.length > 1 ? "Verhalen" : "Verhaal"}</h2><div class="lijst">${p.verhalen.map((v) => verhaalkaart(kant, v)).join("")}</div></section>` : ""}
<section class="deel"><h2>Aktes en andere bronnen</h2><div class="lijst">${p.bronnen.map((b) => bronregel(kant, b)).join("") || '<p class="li">Bekend uit de akten van een kind of kleinkind.</p>'}</div></section>
${lijn ? `<section class="deel"><h2>Levenslijnen</h2><a class="proef" href="#/${kant.id}/lijnen/${esc(p.id)}">${wie.map((q) => `<i${q === p ? ' class="ik"' : ""} data-stijl="margin-left:${lijn.x(vanaf(q))}%;width:${lijn.x(totEnMet(q)) - lijn.x(vanaf(q))}%;background:${doek(q)}${vaag(q)}"></i>`).join("")}<span class="lnk">Bekijk ${naam1(p)} tussen de familie</span></a></section>` : ""}
</div></article></div>` };
  },

  verhaal(_, id) {
    const i = kant.verhalen.findIndex((v) => v.id === id);
    if (i < 0) return schermen.weg(kant);
    const v = kant.verhalen[i];
    const volgend = kant.verhalen[i + 1];
    const scan = v.media?.scan && scanNaam(v.media.scan);
    const erbij = v.media ? `<aside class="erbij">${kaartje(v.media.places)}${scan ? `<a href="#/${kant.id}/akte/${esc(scan)}"><img src="${beeld(kant, scan, "groot")}" alt="" loading="lazy"><b>${esc(v.media.cap)}</b><small>Tik om de akte mee te lezen</small></a>` : ""}</aside>` : "";
    return { ...gewoon(`<h1 tabindex="-1">${esc(v.titel)}</h1>${v.tijd ? `<p class="s">${esc(hoofd(v.tijd))}</p>` : ""}${voorleesknop()}${TIJDLIJN[v.titel] ? `<div class="vertel metlijn"><div><div class="lees">${lang(v.tekst)}</div>${erbij}</div><aside class="tlijn" aria-label="Meelopende tijdlijn"></aside></div>` : `<div class="vertel"><div class="lees">${lang(v.tekst)}</div>${erbij}</div>`}
${v.mensen.length ? `<h2>Gaat over</h2><div class="lijst">${v.mensen.map((p) => regel(kant, p)).join("")}</div>` : ""}
<div class="row">${volgend ? link(kant, `verhaal/${esc(volgend.id)}`, `Verder: ${esc(volgend.titel)}`, "btn o") : ""}${link(kant, "verhalen", "Alle verhalen", "btn o")}</div>`), na: () => { voorlezen(".lees"); if (TIJDLIJN[v.titel]) tijdlijn(zoek("#blad .lees"), zoek("#blad .tlijn"), TIJDLIJN[v.titel]); } };
  },

  meer: () => gewoon(`<h1 tabindex="-1">Meer</h1><div class="keus">${[
    ["landkaart", "Landkaart", "Waar de familie woonde"],
    ["tijdlijn", "Tijdlijn", "De familie en het land, jaar na jaar"],
    ["waaier", "Waaier", "Alle voorouders in één halve cirkel, en per generatie"],
    ["aktes", "Aktes", "Waar alles vandaan komt, met scans om mee te lezen"],
    ["handtekeningen", "Handtekeningen", "Wie kon schrijven, zette zelf zijn naam"],
    ["beroepen", "Beroepen", "Wat ze deden voor de kost"],
    ["vragen", "Open vragen", "Wat we nog niet weten. Misschien weet jij het?"],
    ["feiten", "Feiten en cijfers", "Hoe oud ze werden en welke namen terugkomen"],
    ["uitleg", "Uitleg", "Zo werkt het, en hoe zeker alles is"],
    ["instellingen", "Instellingen", "Letters en kleuren"],
  ].map(([pad, kop, tekst]) => link(kant, pad, `<b>${kop}</b><small>${tekst}</small>`, "")).join("")}</div>`),

  uitleg: () => smal(`<h1 tabindex="-1">Zo werkt het</h1>${uitleg()}<h2>Hoe zeker is het?</h2><p>Bij elk gegeven staat hoe zeker het is.</p>${wieIsWie}
<h2>Wat staat er niet in?</h2><p>Mensen die leven staan er alleen met voor- en achternaam, zonder andere gegevens.</p>
<h2>Fout gezien?</h2><p>Heb je een aanvulling, een foto of een akte? Mail de samensteller: <a class="lnk" href="mailto:${MAIL}">${MAIL}</a>.</p>`),

  landkaart() {
    const alles = plaatsen();
    const lijst = [...alles].sort((a, b) => b[1].length - a[1].length);
    if (!alles.has(stand.plaats)) stand.plaats = lijst[0][0];
    return {
      ...gewoon(`<h1 tabindex="-1">Landkaart</h1><p>Tik op een plaats om te zien wie daar geboren, getrouwd of overleden is. De lijn volgt de stamlijn van vader op zoon.</p>
<div class="krt"><div><div id="land"></div><div class="stap">${REGIONS.map((r, i) => `<button type="button" data-streek="${i}">${esc(r[0])}</button>`).join("")}</div></div><div id="plek" aria-live="polite"></div></div>
<h2>Alle plaatsen</h2><div class="plaatsen">${lijst.map(([n, wie]) => `<span><button type="button" class="lnk" data-plaats="${esc(n)}">${esc(n)}</button> <small>${new Set(wie.map((e) => e.p)).size}</small></span>`).join("")}</div>
<p class="klein">Plaatsen staan er bij benadering, op de dorpskern. Kust en grenzen zijn van nu: de Zuiderzee, de Haarlemmermeer en veel polders zagen er vroeger anders uit. Kaartgegevens: Natural Earth (publiek domein).</p>`),
      na() {
        zoek("#blad .gewoon").addEventListener("click", (e) => {
          const plaats = e.target.closest("[data-plaats]")?.dataset.plaats;
          const nummer = e.target.closest("[data-streek]")?.dataset.streek;
          if (nummer) streek = Number(nummer);
          else if (!plaats) return;
          else {
            stand.plaats = plaats;
            const [b, l] = PLACES[plaats];
            const vak = REGIONS[streek][1];
            if (vak && (b < vak[0] || b > vak[2] || l < vak[1] || l > vak[3])) streek = 0; // anders staat hij niet in beeld
          }
          tekenKaart(alles);
        });
        tekenKaart(alles);
      },
    };
  },

  tijdlijn() {
    const alles = doden.filter(gedateerd);
    const van = Math.min(...alles.map((p) => p.geboortejaar ?? p.sterfjaar));
    return gewoon(`<h1 tabindex="-1">Tijdlijn</h1><p>De familie, met in een groen vak wat er in het land gebeurde.</p><div class="row">${link(kant, "levens", "Bekijk alle levens als balken", "btn o")}</div><ol class="tl">${gebeurd(kant, alles, van, 9999)
      .map((g) => `<li${g.p ? "" : ' class="h"'}><b>${g.jaar}</b><div>${g.p ? mens(g.p, esc(g.tekst)) : esc(g.tekst)}</div></li>`).join("")}</ol>`);
  },

  levens() {
    const wie = doden.filter((p) => p.geboortejaar || p.sterfjaar).sort(opJaar);
    const van = Math.floor((Math.min(...wie.map((p) => p.geboortejaar ?? p.sterfjaar), EVENTS[0][0]) - 10) / 50) * 50;
    const x = (jaar) => ((jaar - van) / (2030 - van)) * 100;
    const strepen = Array.from({ length: Math.floor((2030 - van) / 50) + 1 }, (_, i) => van + i * 50);
    const zonder = doden.length - wie.length;
    return gewoon(`<h1 tabindex="-1">Alle levens</h1><p>Elke balk is een leven, van geboorte of doop tot overlijden. Een korte streep betekent dat maar één jaartal bekend is. De genummerde banen zijn gebeurtenissen in de wereld.</p>
<div class="balken" tabindex="0" aria-label="Alle levens als balken"><div class="bk as2"><span></span><div>${strepen.map((j) => `<small data-stijl="left:${x(j)}%">${j}</small>`).join("")}</div></div>
<div class="bkl"><div class="bk tijd"><span></span><div>${EVENTS.map(([a, b, t], i) => `<i data-stijl="left:${x(a)}%;width:${x(b + 1) - x(a)}%" title="${esc(t)}"><b>${i + 1}</b></i>`).join("")}</div></div>
${wie.map((p) => { const a = p.geboortejaar ?? p.sterfjaar; const b = p.sterfjaar ?? p.geboortejaar; return `<div class="bk"><a class="lnk" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a><div title="${esc(jaren(p))}"><i class="h${p.zeker || "w"}" data-stijl="left:${x(a)}%;width:${x(b + 1) - x(a)}%"></i></div></div>`; }).join("")}</div></div>
<ul class="sleutel waaier">${Object.keys(ZEKERHEID).map((c) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="h${c}" width="18" height="18" rx="4"/></svg>${ZEKERHEID[c]}</li>`).join("")}</ul>
<h2>Wat gebeurde er in de wereld?</h2><ol class="tl nummers">${EVENTS.map(([a, b, t], i) => `<li><b>${i + 1}</b><div>${a}${b > a ? `–${b}` : ""}: ${esc(t)}</div></li>`).join("")}</ol>${zonder ? `<p class="klein">${zonder} voorouders hebben nog geen jaartal en staan niet op deze pagina.</p>` : ""}`);
  },

  waaier: () => ({
    ...gewoon(`<h1 tabindex="-1">Waaier</h1><p>Vaders links, moeders rechts, elke ring een generatie verder terug. Een leeg vak is een voorouder die nog niet gevonden is. Tik op een vak om die kaart te openen.</p><div id="waaiers"></div>
<h2>Alle generaties</h2>${generaties().map((g) => `<h3 class="akte">Generatie ${g.n} <small>${g.naam}</small></h3><div class="plaatsen">${g.laag.map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div>`).join("")}`),
    na() {
      tekenWaaiers();
      zoek("#waaiers").addEventListener("click", (e) => {
        const kleur = e.target.closest("[data-kleur]")?.dataset.kleur;
        if (!kleur) return;
        kleurVan = kleur;
        tekenWaaiers();
        zoek(`[data-kleur="${kleur}"]`).focus({ preventScroll: true });
      });
    },
  }),

  aktes: () => ({
    ...gewoon(`<h1 tabindex="-1">Aktes</h1><p>Per persoon de aktes en andere bronnen. Staat er een scan bij, tik er dan op om de akte mee te lezen.</p>
<label class="f"><span>Zoek in de bronnen</span><input type="search" id="zoek" autocomplete="off" placeholder="${"bijv. doop, Hoorn, 1845"}"></label><p class="klein" id="aantal" role="status"></p><div id="uit"></div>`),
    na() {
      const wie = doden.filter((p) => p.bronnen.length).sort((a, b) => a.stap - b.stap || opJaar(a, b));
      const toon = () => {
        stand.bron = zoek("#zoek").value;
        const woorden = plat(stand.bron).split(/\s+/).filter(Boolean);
        const rijen = wie.map((p) => [p, p.bronnen.filter((b) => { const t = plat(`${b.tekst} ${b.archief} ${p.naam}`); return woorden.every((w) => t.includes(w)); })]).filter(([, b]) => b.length);
        const gevonden = rijen.flatMap(([, b]) => b);
        zoek("#aantal").textContent = `${gevonden.length} bronnen, met ${new Set(gevonden.map((b) => b.scan).filter(Boolean)).size} scans.`;
        zoek("#uit").innerHTML = rijen.map(([p, b]) => `<h2 class="akte">${mens(p)} <small>${jaren(p)}</small></h2>${b.map((x) => bronregel(kant, x)).join("")}`).join("");
      };
      zoek("#zoek").value = stand.bron ?? "";
      zoek("#zoek").addEventListener("input", toon);
      toon();
    },
  }),

  handtekeningen: () => gewoon(`<h1 tabindex="-1">Handtekeningen</h1><p>Wie kon schrijven, zette zelf zijn naam onder de akte. Wie het niet kon, staat in de akte als "niet te kunnen schrijven". Tik op een handtekening om de hele akte te zien.</p><div class="handen">${SIGS.map((s) => handtekening(s, true)).join("")}</div>`),

  beroepen() {
    const lijst = new Map();
    for (const p of doden) for (const ruw of (p.beroep ?? "").split(/[,;]/)) {
      const misschien = /mogelijk|\?/.test(ruw);
      let t = ruw.replace(/\(.*?\)/g, "").replace(/'/g, "").trim().replace(/^in \d{4}\s+/, "").replace(/^(later|mogelijk)\s+/, "").replace(/^(mogelijk)\s+/, "").replace(/\s+in\s+.*$/, "").trim().toLowerCase();
      if (!t || PN.some((n) => n.toLowerCase() === t)) continue;
      const tussen = /\((.*?)\)/.exec(ruw)?.[1];
      if (tussen && GLOSS[tussen]) t = tussen;
      lijst.set(t, [...(lijst.get(t) ?? []), { p, misschien }]);
    }
    const rijen = [...lijst].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "nl"));
    return gewoon(`<h1 tabindex="-1">Beroepen</h1><p>${rijen.length} verschillende beroepen, zoals ze in de akten staan. "Mogelijk" betekent dat de lezing onzeker is.</p><div class="tegels">${rijen.map(([t, wie]) => `<section class="tegel"><h2>${esc(hoofd(t))}</h2>${GLOSS[t] ? `<p class="klein">${esc(GLOSS[t])}</p>` : ""}${wie.sort((a, b) => opJaar(a.p, b.p)).map(({ p, misschien }) => `<p>${mens(p)} <small>${jaren(p)}${misschien ? ", mogelijk" : ""}</small></p>`).join("")}</section>`).join("")}</div>`);
  },

  vragen(_, nummer) {
    const [onzeker, misschien] = ["o", "w"].map((c) => doden.filter((p) => p.zeker === c));
    const namen = (wie) => `<div class="plaatsen">${wie.map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div>`;
    return {
      ...gewoon(`<h1 tabindex="-1">Open vragen</h1><p>Wat we nog niet weten. Weet jij meer, of heb je een foto, bidprentje of akte? Mail de samensteller: <a class="lnk" href="mailto:${MAIL}">${MAIL}</a>.</p>
<div class="lijst">${QUESTIONS.map((v, i) => `<article class="vraag" id="vraag${i + 1}"><h2>${esc(v.q)}</h2>${v.ok ? '<p class="zeker">Beantwoord</p>' : ""}<p class="tekst">${esc(v.t)}</p>
${v.z ? `<details><summary class="lnk">Waar we al zochten</summary><dl class="gezocht">${v.z.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>${v.n ? `<p><b>Nog niet bekeken:</b> ${esc(v.n)}</p>` : ""}</details>` : ""}<div class="mini">${v.ids.map((id) => op.get(id)).filter((p) => p && !p.levend).map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div></article>`).join("")}</div>
<h2>Nog te bewijzen</h2><p>Hoort deze persoon echt in de stamboom? Elke akte die we vinden, kan het zeker maken.</p>
${onzeker.length ? `<h3 class="akte">Onzeker <small>${onzeker.length} voorouders</small></h3>${namen(onzeker)}` : ""}${misschien.length ? `<h3 class="akte">Waarschijnlijk <small>${misschien.length} voorouders</small></h3>${namen(misschien)}` : ""}`),
      na: () => nummer && zoek(`#vraag${Number(nummer)}`)?.scrollIntoView({ block: "start" }),
    };
  },

  feiten() {
    const tel = { z: 0, w: 0, o: 0 };
    for (const p of doden) for (const c of Object.values(p.zk)) tel[c]++;
    const oud = doden.map((p) => {
      const [g, o] = [datum(p.geboren), datum(p.overleden)];
      if (g?.dag && o?.dag && !g.twijfel && !o.twijfel) return { p, n: Math.floor((getal(o.dag) - getal(g.dag)) / 10000), precies: !g.wat && !o.wat };
      return p.geboortejaar && p.sterfjaar && !/–/.test(`${p.geboren}${p.overleden}`) ? { p, n: p.sterfjaar - p.geboortejaar } : null;
    }).filter((x) => x && x.n >= 0).sort((a, b) => b.n - a.n);
    const voornamen = new Map();
    for (const p of doden) { const v = p.naam.split(/[ (]/)[0]; voornamen.set(v, (voornamen.get(v) ?? 0) + 1); }
    const jaartallen = doden.flatMap((p) => [p.geboortejaar, p.sterfjaar]).filter(Boolean);
    const vak = (b, t) => `<div><b>${b}</b><small>${t}</small></div>`;
    return gewoon(`<h1 tabindex="-1">Feiten en cijfers</h1><div class="cijfers">${vak(doden.length, "voorouders")}${vak(generaties().length, "generaties")}${vak(`${Math.min(...jaartallen)}–${Math.max(...jaartallen)}`, "oudste en jongste jaartal")}${vak(plaatsen().size, "plaatsen")}${vak(new Set(kant.bronnen.map((b) => b.scan).filter(Boolean)).size, "scans van aktes")}${vak(tel.z, "gegevens zeker")}${vak(tel.w, "gegevens waarschijnlijk")}${vak(tel.o, "gegevens onzeker")}</div>
<div class="tweeluik"><section><h2>Hoe oud werden ze?</h2><p>Gemiddeld ${Math.round(oud.reduce((s, x) => s + x.n, 0) / oud.length)} jaar, over ${oud.length} voorouders van wie het geboorte- en sterfjaar bekend is.</p><div class="lijst">${oud.slice(0, 5).map((x) => regel(kant, x.p, `${x.precies ? "" : "ongeveer "}${x.n} jaar`)).join("")}</div></section>
<section><h2>Voornamen die terugkomen</h2><ol class="tl">${[...voornamen].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v, n]) => `<li><b>${n}×</b><div>${esc(v)}</div></li>`).join("")}</ol></section></div>
<p class="klein">Met gegevens bedoelen we: geboorte of doop, overlijden, vader en moeder van elke voorouder. Alles op deze pagina wordt berekend uit de stamboom.</p>`);
  },

  instellingen: () => ({
    ...smal(`<h1 tabindex="-1">Instellingen</h1><label class="vink"><input type="checkbox" id="groot"> Grotere letters op dit apparaat</label><fieldset><legend>Kleuren op dit apparaat</legend>${[["", "Zoals het apparaat"], ["licht", "Licht"], ["donker", "Donker"]].map(([w, tekst]) => `<label class="vink"><input type="radio" name="kleur" value="${w}"> ${tekst}</label>`).join("")}</fieldset>`),
    na() {
      const vink = zoek("#groot");
      vink.checked = localStorage.getItem("groot") === "ja";
      vink.addEventListener("change", () => { localStorage.setItem("groot", vink.checked ? "ja" : "nee"); letters(); });
      for (const keuze of document.querySelectorAll('[name="kleur"]')) {
        keuze.checked = keuze.value === (localStorage.getItem("kleur") ?? "");
        keuze.addEventListener("change", () => { localStorage.setItem("kleur", keuze.value); letters(); });
      }
    },
  }),
};
const kies = (_, id) => op.get(id ?? stand.laatst[kant.id]) ?? (id ? null : kant.begin);

// ---- het raamwerk

function balk(scherm) {
  const actief = HOOFD[scherm] ?? "meer";
  zoek("#top").innerHTML = `<p class="fam">Familie ${esc(kant.familie)}</p><nav aria-label="Hoofdmenu">${[["start", "Start"], ["kaart", "Boom"], ["verhalen", "Verhalen"], ["zoeken", "Zoeken"], ["meer", "Meer"]]
    .map(([pad, tekst]) => `<a href="#/${kant.id}/${pad}"${pad === actief ? ' aria-current="page"' : ""}>${tekst}</a>`).join("")}</nav>`;
}

/** Oude adressen, zoals #stamboom/G66 of #bronnen, blijven werken. */
const OUD = { stamboom: "kaart", verhalen: "verhalen", kaart: "landkaart", tijdlijn: "tijdlijn", beroepen: "beroepen", vragen: "vragen", feiten: "feiten", bronnen: "aktes", zoeken: "zoeken", start: "start" };
function oudAdres() {
  const m = /^#([a-z]+)(?:\/(\w+))?$/.exec(location.hash);
  if (m && Object.hasOwn(OUD, m[1])) history.replaceState(null, "", `#/${kant.id}/${OUD[m[1]]}${m[2] ? `/${m[2]}` : ""}`);
}

function toon({ html, na }) {
  const blad = zoek("#blad");
  blad.innerHTML = html;
  stijlen(blad);
  document.body.classList.toggle("opbeeld", Boolean(blad.querySelector(".held"))); // dan ligt het menu over het beeld
  const kop = blad.querySelector("h1");
  document.title = kop.textContent.startsWith("Familie ") ? kop.textContent : `${kop.textContent} | Familie ${kant.familie}`;
  kop.focus({ preventScroll: true });
  scrollTo(0, 0);
  na?.();
}

/** Mensen die leven hebben geen kaart: hun naam is gewone tekst. */
function levendenZonderLink() {
  for (const p of kant.mensen) if (p.levend) {
    for (const a of document.querySelectorAll(`#blad a[href$="/${CSS.escape(p.id)}"]`)) {
      if (a.closest("svg")) { a.removeAttribute("href"); continue; }
      const naam = document.createElement("span");
      naam.className = `${a.className} levend`.replace("lnk", "").trim();
      naam.append(...a.childNodes);
      a.replaceWith(naam);
    }
  }
}

function teken() {
  oudAdres();
  const adres = location.hash;
  const terug = spoor.at(-2)?.adres === adres;
  if (spoor.length && !terug && spoor.at(-1).adres !== adres) spoor.at(-1).hoogte = scrollY;
  const [, , scherm = "start", id] = decodeURIComponent(adres).split("/");
  const naam = Object.hasOwn(schermen, scherm) ? scherm : "weg";
  balk(naam);
  toon(schermen[naam](kant, id));
  if (terug) spoor.pop();
  else if (spoor.at(-1)?.adres !== adres) spoor.push({ adres, hoogte: 0 });
  spoor.at(-1).titel = naam === "start" ? "Start" : naam === "lijnen" ? "Levenslijnen" : zoek("#blad h1").textContent;
  terugknop(kant, naam);
  if (terug) scrollTo(0, spoor.at(-1).hoogte);
}

history.scrollRestoration = "manual";
new MutationObserver(levendenZonderLink).observe(zoek("#blad"), { childList: true, subtree: true });
zoek("#voet").innerHTML = `<p>${""}Akten uit Nederlandse archieven met bronvermelding en link naar het archief. Mensen die leven staan er alleen met hun naam. Voorlezen gaat met computerstemmen.</p><p>Fout gezien of een aanvulling? <a class="lnk" href="mailto:${MAIL}">${MAIL}</a></p>`;
letters();
addEventListener("hashchange", teken);
teken();
