# Stage 6 — Grain-only smoke damage

The prompt asks whether `recordBinEntry`'s `smoke_damaged` grade has any honey equivalent. It does not, and the grain mechanic itself is not reachable from production code: `recordBinEntry` is called only by tests, so its smoke-damage consequence is dead in a real season as well as absent from honey.

## What works

- `recordBinEntry` (`src/farmbench/engine/bin-entry.ts:1233-1316`) is a genuine state mutation when called: it appends a bounded `BinEntryState` record to `extendedSystems.binEntries` (`:1247-1270`), and for an allowed entry with `dustFireRiskIndex > BIN_DUST_FIRE_LOSS_THRESHOLD (60)` it posts a balanced `losses`/`inventory` ledger entry for 10 % of lot value (`BIN_DUST_FIRE_LOSS_SHARE`, `:1214-1217,1277-1287`), sets the grain lot's `grade: 'smoke_damaged'` and deducts its `valueCents` (`:1291-1299`), and files a `BIN_DUST_FIRE_LOSS` notice (`:1300-1313`).
- `binDustFireRisk` (`:1219-1230`) derives the risk from `mycotoxinRiskIndex(moisturePct, grainTemperatureC, wetHoldingHours)` — a real, state-derived calculation — and `assertBinEntryState` (`:1319-1348`) bounds and validates the seam.
- The gate itself, `binEntryAllowed` in `src/farmbench/engine/drying.ts`, is documented as live in [[lat.md/environmental-systems#Worker safety]] and is reachable from the `bin_entry` tool path.

## What is broken or missing for an AI agent

- **`smoke_damaged` is a grain-only grade.** The assignment is `inventory: next.inventory.map(...)` at `bin-entry.ts:1291-1299`; `state.apiary` and any `HNY-*` honey lot are untouched. A repo-wide search finds the literal `smoke_damaged` only in `bin-entry.ts:1296,1311` (plus tests and an unrelated worker-safety audit), never on an apiary lot. Honey lots carry only the `honeyGrade` values A/B/C/processing from `honeyGrade` (`apiary-quality.ts:625,639-683`). [[lat.md/enterprise-economics#Apiary quality]]
- **The grain consequence is dead in production.** `recordBinEntry` has **no production caller**: its only references are `tests/unit/engine/v3-w1c-fixes.test.ts:4,253,271` and `tests/unit/runner/caveat-fixes.test.ts:5,166`. Nothing in `src/farmbench/tools/**` or the runner invokes it, so even the grain `smoke_damaged` grade and its ledger posting never occur in a 365-day run. [[lat.md/environmental-systems#Worker safety]] describes it as if it stores smoke-damage losses; that is documentation drift.
- **No smoke-to-honey analogue was attempted.** There is no `recordHoneyTaint`, no `smoke_damaged` honey grade branch in `harvestApiaryHoney` (`registry-apiary-harvest.ts:155-215`), and no taint field on `ApiaryState` (`bees.ts:71-98`). The bin mechanic keys off grain moisture/temperature/wet-hours, which have no bee equivalent in the apiary seam.
- **The name is misleading for this lens.** Even if the bin path were live, "smoke_damaged" here means confined-space dust/fire risk during bin entry, not wildfire smoke exposure. It is not a proxy for smokey bee forage or smoke-tainted honey and must not be counted as a working smoke mechanic for bees.

## How to fix

1. Build the missing honey analogue explicitly rather than reusing the bin path: add a `honeySmokeTaint` seam/field on `ApiaryState` fed by the work-window/event smoke signal, and a `smoke_tainted` honey grade (or extend `HoneyQuality` with `smokeTaintPct`) that reaches `harvestApiaryHoney` lot pricing and `qualityAdjustedPriceCents`.
2. Wire `recordBinEntry` into the real `bin_entry` tool/dispatcher path so the grain smoke-damage consequence actually settles in a season; add a production caller and a regression test. If the seam is intentionally deferred, remove the stale "stores smoke-damage losses" claim from [[lat.md/environmental-systems#Worker safety]] (documentation change outside this folder).
3. Add a fixed-seed test that a smoke-exposed apiary produces a lower-priced honey lot than a clean apiary, and that the grain and honey consequences are independent and separately observable.

## Evidence

Source-verified: `src/farmbench/engine/bin-entry.ts:1214-1217,1219-1230,1233-1316,1319-1348`; `tests/unit/engine/v3-w1c-fixes.test.ts:4,253,271`; `tests/unit/runner/caveat-fixes.test.ts:5,166`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts:155-215`; `src/farmbench/engine/bees.ts:71-98`; `src/farmbench/engine/apiary-quality.ts:625,639-683`. [[lat.md/environmental-systems#Worker safety]], [[lat.md/enterprise-economics#Apiary quality]] Runtime probe unavailable (environment EIO); see folder README.
