# Root-crop storage specialist (potatoes & sugar beets) — audit index (source-only)

- Prompt: `prompts/scenario-prompts/24-root-crop-storage-farmer.md`
- Method: manual source trace only (`read`/`glob`/`grep`). No bash, tests, lint, typecheck, `lat check`, scripts, or providers; **runtime not re-probed**.
- Planned run identity in every matrix: **seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon**.
- Labels: **source-verified** / **committed-artifact** / **historical**.

## Verdict

**Partially functional** (source-only; runtime success not claimed).

- **Technical support: Partially functional.** Live chain verified: `order_input` (`seed-potato` lb, `seed-sugar_beet` seeds) → `plant_field` work orders → tending gates (`checkApplicationLabel` family, PHI/REI via `harvestAllowed`) → harvest completion stamps `potatoCureOutcome`/`sugarBeetQuality` + `storageQuality` onto the exact lot → optional `build_root_storage` (calibrated-band quote, cash + owner-hours) or an auto-funded structure inside `store_root_crop` (cwt/t/short-ton capacity) → single-writer Night decay `advanceStoredCropQuality` (market-system explicitly skips root units; grain drying/`prep_bin` correctly inapplicable) → `sell_spot` (evening, engine quote, lien/withdrawal gates) and `sell_direct` channels that list potato. Two High defects remain: caller clamp/cellar labels grant free protection (F24-01 residual), and sugar-beet sucrose/tare decay compounds quadratically (F24-02).
- **Economic viability: Not established.** No persona run executed. Published prices are provisional: potato seed 28 ¢/lb × 2,200 lb/ac, beet seed 1 ¢/seed × 55,000/ac (integer-cent floor), potato base 1,200 ¢/cwt, beet base 4,800 ¢/t (catalog) vs 600 ¢ profile fallback, root-store capital at calibrated bin band per bushel-equivalent. Whether a stored potato/beet season beats immediate sale after seed+spray+structure capital is run-dependent.

## Stages

| # | Stage | Document | Gate verdict |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pass |
| 2 | Acquisition and planting | [02-acquisition-and-planting.md](02-acquisition-and-planting.md) | Pass |
| 3 | Tending | [03-tending.md](03-tending.md) | Pass |
| 4 | Harvest | [04-harvest.md](04-harvest.md) | Pass |
| 5 | Cure and store | [05-cure-and-store.md](05-cure-and-store.md) | Partial (F24-01/F24-02/F24-04) |
| 6 | Sale | [06-sale.md](06-sale.md) | Pass |
| 7 | Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Partial; economics not established (F24-03/F24-05) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Prior-lead status

- Historical prompt note "Still open (High): F24-01 — `store_root_crop` accepts caller `clampCondition`/`frostProtection` and persists it without requiring a real structure or posted protection cost": **structure half resolved** — `store_root_crop` now auto-funds a real structure (`findOrCreateRootStructure` → `fundRootStore`, catalog quote, cash + owner-hours checks) when none is named/found, and `build_root_storage` charges the same quote. **Protection half remains**: `clampCondition` (default `protected`), `frostProtection:true`, `ventilationOn`, and caller `temperatureC`/`relativeHumidityPct` persist free and drive Night multipliers/frost immunity; `clampHoldDays` is validated/persisted/observed but has no engine consumer. Tracked as F24-01 (High, residual).
- "Resolved since audit: none" (historical): not adopted; re-derived.
