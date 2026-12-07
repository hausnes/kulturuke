// Dikta ligg alt i HTML-en (sjå bygg.mjs). Skriptet legg berre til filtrering.

const liste = document.getElementById("diktliste");
const filter = document.querySelector(".filter");
const kategoriChips = document.getElementById("kategorier");
const forfatterValg = document.getElementById("forfatter");
const antallTekst = document.getElementById("antall");

const sorter = (a, b) => a.localeCompare(b, "nb");

const alleDikt = [...liste.querySelectorAll("li.dikt")].map((li) => ({
  li,
  kategorier: li.dataset.kategoriar.split(" ").filter(Boolean),
  forfatter: li.dataset.forfattar,
}));

const tomMelding = document.createElement("li");
tomMelding.className = "tom";
tomMelding.textContent = "Ingen dikt passar filteret.";

let valgtKategori = "";
let valgtForfatter = "";

function start() {
  lesFraUrl();
  lagKategoriChips();
  lagForfatterValg();
  filter.hidden = false;
  visDikt();
}

function lesFraUrl() {
  const params = new URLSearchParams(location.search);
  valgtKategori = params.get("kategori") ?? "";
  valgtForfatter = params.get("forfatter") ?? "";
}

function skrivTilUrl() {
  const params = new URLSearchParams();
  if (valgtKategori) params.set("kategori", valgtKategori);
  if (valgtForfatter) params.set("forfatter", valgtForfatter);
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : location.pathname);
}

function lagKategoriChips() {
  const kategorier = [...new Set(alleDikt.flatMap((d) => d.kategorier))].sort(sorter);

  for (const kategori of ["", ...kategorier]) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = kategori || "Alle";
    if (kategori) chip.dataset.kategori = kategori;
    chip.setAttribute("aria-pressed", String(kategori === valgtKategori));

    chip.addEventListener("click", () => {
      valgtKategori = kategori;
      for (const c of kategoriChips.children) {
        c.setAttribute("aria-pressed", String(c === chip));
      }
      oppdater();
    });

    kategoriChips.append(chip);
  }
}

function lagForfatterValg() {
  const forfattere = [...new Set(alleDikt.map((d) => d.forfatter))].sort(sorter);

  for (const forfatter of forfattere) {
    forfatterValg.append(new Option(forfatter, forfatter));
  }
  forfatterValg.value = forfattere.includes(valgtForfatter) ? valgtForfatter : "";
  valgtForfatter = forfatterValg.value;

  forfatterValg.addEventListener("change", () => {
    valgtForfatter = forfatterValg.value;
    oppdater();
  });
}

function oppdater() {
  skrivTilUrl();
  visDikt();
}

function visDikt() {
  let treff = 0;
  for (const d of alleDikt) {
    const synleg =
      (!valgtKategori || d.kategorier.includes(valgtKategori)) &&
      (!valgtForfatter || d.forfatter === valgtForfatter);
    d.li.hidden = !synleg;
    if (synleg) treff++;
  }

  if (treff === 0) liste.append(tomMelding);
  else tomMelding.remove();

  antallTekst.textContent =
    treff === alleDikt.length ? `${alleDikt.length} dikt` : `Viser ${treff} av ${alleDikt.length} dikt`;
}

start();
