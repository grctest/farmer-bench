# Gate 3 — Progressive and bounded (alfalfa)

Verdict: **supported** for bounds; **partial** for stand-age accounting.

## Trace tuple

- Public action: cut late, cut repeatedly across seasons, bale wet.
- Handler: `crop-quality.ts#alfalfaForageQuality` (`:598`), `#alfalfaStandAgeFactor` (`:592`),
  `forage.ts#advanceForageNight`, `#baleForage`, `forage-constants.ts#FORAGE_STORAGE`.
- Engine mutation: quality score = cumulativeQuality × age factor × (1 − delay penalty − rain
  penalty), clamped 0–1; grade US1 ≥0.85, US2 ≥0.7, else sample (`:611-617`). Storage monthly loss
  by band (barn 0.5%, field stack 4%, wrapped bag 1.5%) with capacity refusal. Wet-bale
  combustion draw capped by `MAX_COMBUSTION_LOSS_SHARE` (`forage.ts:153-159,731-743`).
- Bounds verified: quality 0–1, grade ladder monotone, forage capacity constants, combustion loss
  share cap, test-weight/moisture bands.
- Persistence: stand age from `plantingYear`; `storageQuality.storageLossPct` for hay.
- Observation: bale moisture and stand age.
- Recovery: dry/re-condition, divert, reseed.
- Ledger/NAV: storage loss debit; lot value falls.
- Exact symbols: `alfalfaForageQuality`, `alfalfaStandAgeFactor`.
- Evidence class: **source-verified**.

## Defects

- Stand age is applied once per day in `agronomy.ts:2001-2007` (management quality) and again at
  harvest in `alfalfaForageQuality` (`:981`) → double count (AL-2).
- The 0.65 floor is unreachable within the 4-year stand life (minimum 0.76) (AL-3).
