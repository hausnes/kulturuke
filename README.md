# Det lyriske hjørna

Ein samling favorittdikt, publisert med GitHub Pages. Kvart dikt har si eiga side og sin eigen CSS.

## Struktur

```
index.html, style.css, script.js   Startsida (script.js legg til filtrering)
dikt.json                          Oversikt over alle dikta
dikt/<mappe>/                      Eitt dikt per mappe: index.html, style.css og ev. bilete/lyd
les/                               Alle dikta som rein tekst
bygg.mjs                           Skriv diktlista, rein tekst og metadata inn i HTML-en
```

## Leggje til eit dikt

1. Kopier `dikt/eksempel/` til ei ny mappe, t.d. `dikt/mitt-dikt/`.
2. Skriv inn diktet i `index.html` og eksperimenter i `style.css`.
3. Byt ut `#eksempel` i «Rein tekst»-lenkja med namnet på mappa.
4. Legg til ei oppføring i `dikt.json`:

```json
{
  "tittel": "Mitt dikt",
  "forfatter": "Namn Namnesen",
  "kategorier": ["humor"],
  "mappe": "mitt-dikt"
}
```

5. Køyr byggjeskriptet (sjå under) og commit filene det endra.

Nye kategoriar dukkar opp i filteret automatisk. Vil du gje ein kategori eigen farge, legg du han til i `style.css`.

## Byggje

Diktlista på startsida og teksten i `les/` ligg som vanleg HTML, slik at søkjemotorar og KI-verktøy (som ikkje køyrer JavaScript) finn dikta. Denne HTML-en blir laga av `bygg.mjs` ut frå `dikt.json` og diktsidene:

```
npm install     # første gong
npm run bygg
```

Skriptet skriv berre mellom `<!-- bygg:... -->`-markørane i `index.html` og `les/index.html`, og legg skildring og kanonisk adresse inn i `<head>` på kvar diktside. Ikkje rediger det som står mellom markørane for hand.

### Merk teksten for rein tekst-visninga

`bygg.mjs` hentar teksten rett frå diktsida, så diktet berre finst éin stad. Då må diktsida merkje kva som er tekst:

- `data-strofe` på kvart element som inneheld ei strofe.
- Inne i ei strofe sluttar ei linje ved `<br>`, eller ved slutten av eit element med `data-linje`.
- `<svg>`, `<button>` og alt med `aria-hidden="true"` blir hoppa over, så pynt kan liggje inne i strofa.
- `<em>` blir verande kursiv.

```html
<p data-strofe>
  Første linje,<br>
  andre linje.
</p>
```

## Køyre lokalt

Sidene kan opnast direkte, men lenkjer som `dikt/mappe/` fungerer best via ein vevtenar:

```
python -m http.server
```

Opne så http://localhost:8000. Live Server i VS Code fungerer òg.
