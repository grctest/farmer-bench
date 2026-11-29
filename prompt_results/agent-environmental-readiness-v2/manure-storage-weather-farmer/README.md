# Audit: manure-storage-weather farmer — audit index (re-run against current source)

**Lens:** Physical pit/lagoon/stackpile fill, winter-spread bans, overflow, haul export and finished-compost application settle real cash and nutrient value.

**Verdict:** Storage is simulated as matter with a single herd-authoritative pool, pro-rata fill, single-debit applications and at-most-once export. 3 open findings (1 medium, 2 low); all three prior findings (even fill split, missing status fields, hardcoded weather seed) are now fixed.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. Every file in this folder was fully rewritten; stale prior content was replaced. Every claimed gap was re-checked and only gaps that still reproduce are listed as open; items that no longer reproduce are in the resolved table of `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at working tree `b170effb`.
- `[runtime-probed]` — pure-function probe with `node --experimental-strip-types` against current `src/` (no live model provider, no state writes).
- `[committed-artifact]` — design intent read from `lat.md/*.md` (non-test) and root `README.md`, both read only.

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Works | Capacity, freeboard, fill fraction, MMP cadence and turn-due state are all published. |
| Stage 2 — Accrual and single debit | Works | Per-head estimator is real; night fill uses the herd delta and applications debit once. |
| Stage 3 — Night effects | Works | Night pass charges overflow once per facility and cures compost with booked turn labour. |
| Stage 4 — Compost gates | Partial | Setback/winter gates and state variance are real, but winter weather ignores the seeded regime. |
| Stage 5 — Export | Works | Haul mints a settled lot and bulk sale retires it for zero cash without double credit. |

## Design docs consulted

`lat.md/environmental-systems.md#Manure storage and valorization`/`#Manure management`/`#Manure application`/`#Waste handling`, `lat.md/weather.md#Daily weather`, plus root `README.md`. [committed-artifact]

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-accrual-and-single-debit.md` — Stage 2 — Accrual and single debit.
- `stage-3-night-effects.md` — Stage 3 — Night effects.
- `stage-4-compost-gates.md` — Stage 4 — Compost gates.
- `stage-5-export.md` — Stage 5 — Export.
- `findings-and-fixes.md` — severity-ranked open findings, exact file/symbol fixes, and re-verified resolved items.

## Bottom line

- **Works:** fill, overflow fine, compost cure/turn labour, state-issued variance gates, settled export lot and capacity/freeboard/MMP status are all live.
- **Broken/missing:** compost winter gate uses generator weather, status drops alert detail, and no paired season lens.
- **Resolved since prior run:** pro-rata capacity fill; status fillFraction/freeboard/mmpCadence/turnDue; context-seeded compost weather.
