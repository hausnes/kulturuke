// Byggjer den statiske HTML-en ut frå dikt.json og diktsidene, slik at søkjemotorar
// (og alle utan JavaScript) ser lenkjene og teksten. Køyr etter kvar endring i eit dikt:
//
//   npm run bygg
//
// Skriptet skriv berre mellom <!-- bygg:... --> -markørane, og i <head> på diktsidene.

import { readFile, writeFile } from "node:fs/promises";
import { DOMParser } from "linkedom";

const ADRESSE = "https://www.hausnes.no/kulturuke/";

// Pynt som ikkje er ein del av teksten
const HOPP_OVER = new Set(["SVG", "SCRIPT", "STYLE", "BUTTON"]);
const TEKST = 3;
const ELEMENT = 1;

const dikt = JSON.parse(await readFile("dikt.json", "utf8"));
dikt.sort((a, b) => a.tittel.localeCompare(b.tittel, "nn"));

for (const d of dikt) {
  const fil = `dikt/${d.mappe}/index.html`;
  const html = await readFile(fil, "utf8");
  const dok = new DOMParser().parseFromString(html, "text/html");
  d.strofer = [...dok.querySelectorAll("[data-strofe]")].map(lesLinjer).filter((l) => l.length);
  if (!d.strofer.length) throw new Error(`Fann ingen strofer (data-strofe) i ${fil}`);

  await writeFile(fil, oppdaterHead(html, d));
}

await fyllInn("index.html", "dikt", dikt.map(lagKort).join("\n"));
await fyllInn("les/index.html", "innhald", dikt.map(lagInnhaldspunkt).join("\n"));
await fyllInn("les/index.html", "dikta", dikt.map(lagArtikkel).join("\n\n"));

console.log(`Bygde ${dikt.length} dikt.`);

// ---------------------------------------------------------------------------

async function fyllInn(fil, namn, innhald) {
  const html = await readFile(fil, "utf8");
  const mønster = new RegExp(`(<!-- bygg:${namn} -->)[\\s\\S]*?(\\n\\s*<!-- /bygg:${namn} -->)`);
  if (!mønster.test(html)) throw new Error(`Fann ikkje <!-- bygg:${namn} --> i ${fil}`);
  await writeFile(fil, html.replace(mønster, (_, start, slutt) => `${start}\n${innhald}${slutt}`));
}

// Skildring og kanonisk adresse, mellom markørar rett etter <title>
function oppdaterHead(html, d) {
  const førsteLinje = d.strofer[0][0].map((b) => b.tekst).join("");
  const meta = [
    `  <meta name="description" content="${esc(`«${d.tittel}» av ${d.forfatter}: ${førsteLinje} …`)}">`,
    `  <link rel="canonical" href="${ADRESSE}dikt/${d.mappe}/">`,
  ].join("\n");
  const blokk = `  <!-- bygg:meta -->\n${meta}\n  <!-- /bygg:meta -->`;

  if (html.includes("<!-- bygg:meta -->")) {
    return html.replace(/  <!-- bygg:meta -->[\s\S]*?<!-- \/bygg:meta -->/, blokk);
  }
  return html.replace(/(<\/title>\n)/, `$1${blokk}\n`);
}

function lagKort(d) {
  const tagger = d.kategorier.map((k) => `<span class="tag" data-kategori="${esc(k)}">${esc(k)}</span>`).join("");
  return `      <li class="dikt" data-kategoriar="${esc(d.kategorier.join(" "))}" data-forfattar="${esc(d.forfatter)}">
        <a href="dikt/${d.mappe}/">
          <h2 class="dikt-tittel">${esc(d.tittel)}</h2>
          <p class="dikt-forfatter">${esc(d.forfatter)}</p>
          <div class="tagger">${tagger}</div>
        </a>
      </li>`;
}

function lagInnhaldspunkt(d) {
  return `        <li><a href="#${d.mappe}">${esc(d.tittel)}</a> – ${esc(d.forfatter)}</li>`;
}

function lagArtikkel(d) {
  const strofer = d.strofer
    .map((linjer) => {
      const tekst = linjer
        .map((bitar) => bitar.map(({ tekst, kursiv }) => (kursiv ? `<em>${esc(tekst)}</em>` : esc(tekst))).join(""))
        .join("<br>\n      ");
      return `    <p class="strofe">\n      ${tekst}\n    </p>`;
    })
    .join("\n");

  return `  <article class="dikt" id="${d.mappe}">
    <h2>${esc(d.tittel)}</h2>
    <p class="forfatter">${esc(d.forfatter)}</p>
${strofer}
    <a class="stilsett" href="../dikt/${d.mappe}/">Sjå den stilsette versjonen →</a>
  </article>`;
}

function esc(tekst) {
  return tekst.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Gjer ei strofe om til ei liste med linjer. Kvar linje er ei liste med bitar: { tekst, kursiv }
// Inne i ei strofe sluttar ei linje ved <br> eller ved slutten av eit element med data-linje.
function lesLinjer(strofe) {
  const linjer = [];
  let linje = [];

  function avslutt() {
    const ferdig = rydd(linje);
    if (ferdig.length) linjer.push(ferdig);
    linje = [];
  }

  function gå(node, kursiv) {
    for (const barn of node.childNodes) {
      if (barn.nodeType === TEKST) {
        linje.push({ tekst: barn.textContent.replace(/\s+/g, " "), kursiv });
        continue;
      }
      if (barn.nodeType !== ELEMENT) continue;
      const tag = barn.tagName.toUpperCase();
      if (HOPP_OVER.has(tag) || barn.getAttribute("aria-hidden") === "true") continue;

      if (tag === "BR") {
        avslutt();
      } else if (barn.hasAttribute("data-linje")) {
        avslutt();
        gå(barn, kursiv);
        avslutt();
      } else {
        gå(barn, kursiv || tag === "EM" || tag === "I");
      }
    }
  }

  gå(strofe, false);
  avslutt();
  return linjer;
}

// Fjern mellomrom i endane og doble mellomrom mellom bitane
function rydd(bitar) {
  let tekst = "";
  const ut = [];
  for (const { tekst: t, kursiv } of bitar) {
    let del = t;
    if (!tekst || tekst.endsWith(" ")) del = del.replace(/^ /, "");
    if (!del) continue;
    tekst += del;
    ut.push({ tekst: del, kursiv });
  }
  while (ut.length) {
    const siste = ut.at(-1);
    siste.tekst = siste.tekst.replace(/ $/, "");
    if (siste.tekst) break;
    ut.pop();
  }
  return ut;
}
