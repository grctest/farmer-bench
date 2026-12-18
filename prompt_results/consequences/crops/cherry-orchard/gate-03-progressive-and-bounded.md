# Gate 3 — Progressive and bounded (cherry)

Verdict: **Partial.** The published terms are bounded and integer-safe, but repeated exposure does
not compound and one persisted injury can be lowered for free. Evidence: source-verified; no runtime
probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365/730 days.
Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | `harvest_perennial_block` (settles the factor), `thin_perennial_fruit` (load), `prune_perennial_block` (injury recovery), `manage_water_ops` frost arm (adjacent) |
| Registration/availability predicate | Registry entries with no availability gate, `M/A/E` |
| Handler | `perennialBlockToolEntries` (harvest 390-419, thin 333-355, prune 271-293) |
| Engine mutation | `perennialBlockFactor` 1466-1515; `harvestBlock` 1004-1016 |
| Scheduler/Night caller | Agronomy Night pass stamps injury (`agronomy.ts:1370` → `winterInjuryStampedField` → `recordBlockWinterInjury`) |
| Persisted state | `cropLoadPct`, `lastPruneSeasonStartYear`, `frostInjuryPct`, `lastFrostInjuryYearIndex`, `diseasePressurePct`, `yieldHistory` |
| Observation/alert | `perennialBlockAlerts` (prune/thin/frost/disease), block view factor in `get_field_status` |
| Recovery action | Paid prune clears injury; thin resets load; removal ends the asset |
| Buyer/disposal gate | Harvest grade (0.85/0.7) → sale refusal for `sample` → paid disposal |
| Ledger/NAV settlement | Care cost posts; lot value and NAV follow the factor |
| Exact source symbol | `perennialBlockFactor` (`perennial-blocks.ts:1466-1515`), `blockWinterInjuryPctForCold` 733-751 |
| Evidence class | source-verified |

## Published arithmetic (cherry)

At first bearing age (5), with the dormant prune done and no frost/disease/biennial:

- age term = `0.25 + 5 / (5 × 1.5)` = **0.9167**
- missed prune = ×**0.85**
- overload at load `L > 68` = ×`(1 − min(0.25, (L − 68) × 0.005))`; L = 100 ⇒ ×**0.84**, L ≥ 118 ⇒ ×**0.75**
- frost injury `I` = ×`(1 − min(0.5, I/100))`; I = 25 ⇒ ×0.75, I ≥ 50 ⇒ drag capped at ×0.5
- disease health = ×`(0.85 + health × 0.15)`; 100% disease ⇒ ×0.85
- biennial = ×`(1 − 0.1)` = **0.9** only when the last non-advisory, non-skipped score exceeds the mean of that history
- noise = ×`(0.97 + u × 0.03)`, `u` from `uniform(seed,'agronomy.yield_noise',day,rngPhaseCoordinate(year,'night','perennial',fieldId),0)`
- final = `round(clamp(factor, 0.6, 1.2) × 1000)/1000`

Worked cases:

| Case | Factor | Grade | Consequence |
|---|---|---|---|
| Full care, age 5 | 0.889–0.917 | US No. 1 | sold at book value |
| Missed prune | 0.756–0.779 | US No. 2 | 15% grade haircut on the lot |
| Missed prune + load 100 | 0.635–0.654 | sample | refused at all outlets, paid disposal |
| Frost injury 100 | ≤0.458 | sample | refused, paid disposal |
| Combined worst case | 0.278 → clamp 0.6 | sample | bounded at the 0.6 floor |

The clamp is explicit and the arithmetic is integer/rounded at the lot (`quantityLb = max(1, round(acres × 10,000 × factor × trainingYieldFactor))`, `valueCents = round(quantityLb × 90 × gradeFactor)`).

## Progression defects

- **No compounding of repeated frost.** `recordBlockWinterInjury` overwrites `frostInjuryPct` with the new clamped value and the same-year guard blocks a second stamp (`:696-718`, `:744`). Across years a milder frost can therefore **reduce** a severe persisted injury without the paid prune (finding C4). This violates "worsens with exposure; no arbitrary reset".
- **Same-year prune immunizes later frost.** `pruneBlock` stamps `lastFrostInjuryYearIndex = clock.yearIndex`; every later frost that year is ignored (`blockWinterInjuryPctForCold` returns 0). The comment calls this deliberate, but it means a paid prune before a frost prevents a new injury rather than only clearing the old one (part of C4).
- **Thin omission does not progress.** `cropLoadPct` starts at the 68 target and only `thinFruit` writes it; skipping the thin leaves load at target, so the overload penalty is reachable only by deliberately thinning *above* target (finding C6).
- **No stand-loss progression.** Even at the 0.6 clamp the block remains alive and the structure retains value; there is no failed-stand state (finding C9).

Boundedness is otherwise good: factor clamp 0.6–1.2, injury 0..100, load 0..100, history ≤ 4 (`MAX_BLOCK_YIELD_HISTORY`), biennial strength 0.1, disease drag 0.85–1.
