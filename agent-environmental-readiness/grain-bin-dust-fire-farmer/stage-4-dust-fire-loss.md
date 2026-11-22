# Stage 4 — Dust-fire loss

The question is whether a high-risk entry truly destroys or smoke-damages grain rather than printing a notice. The answer is **yes for value and grade, no for physical bushels**: `recordBinEntry` debits 10 % of the lot's book value, posts a balanced `losses`/`inventory` ledger entry, relabels the lot `smoke_damaged`, and emits a notice. That grade is honoured at sale. The magnitude and the absence of any quantity loss are uncalibrated, and the whole consequence path is reachable only through the `bin_entry` tool (the duplicate `enter_bin` path skips it — see [stage 3](stage-3-entry-gating.md)).

## What works

- `BIN_DUST_FIRE_LOSS_THRESHOLD = 60` and `BIN_DUST_FIRE_LOSS_SHARE = 0.1` are published constants (`src/farmbench/engine/bin-entry.ts:30,33`). `recordBinEntry` applies the loss only when `input.allowed === true` **and** `dustFireRiskIndex > 60` (`:87-92`), so denied or low-risk entries do not pay.
- The loss is a real state mutation: `lossCents = round(lot.valueCents · 0.1)` (`:93`), a `postLedgerEntry` debits `losses` and credits `inventory` (`:95-103`), the lot's `valueCents` is reduced by that amount and its `grade` becomes `'smoke_damaged'` (`:107-115`), and a deduplicated `BIN_DUST_FIRE_LOSS` notice is appended (`:116-129`). [[lat.md/crops#Yield and harvest]]
- The smoke grade is a first-class sale grade: `GRADE_DISCOUNTS.smoke_damaged = 0.35` (`market-sale-paths.ts:34`), and it is deliberately **not** in `GRAIN_AGE_LADDER` (`engine/markets.ts:529-534`) nor regraded by `grainGradeAfterDrying` (`crop-quality.ts:798-807`), so Night shrink and drying do not erase the damage before sale.
- The loss path is seeded-test-verified: `binDustFireRisk(lot,30) > 60` then `recordBinEntry` yields `grade === 'smoke_damaged'`, a `BIN_DUST_FIRE_LOSS` notice, and one `binEntries` record (`tests/unit/runner/caveat-fixes.test.ts:164-177`). [[lat.md/compliance-trade]]

## What is broken or missing for an AI agent

- **No bushels are destroyed.** `recordBinEntry` changes only `valueCents` and `grade`; `lot.quantity` is untouched (`bin-entry.ts:107-115`). A real dust fire that destroys or smoke-damages grain would also reduce saleable bushels; the persona's "fire truly destroys grain" expectation is only half met. There is no emitted `fire`/`dust_explosion` event either — the consequence is a notice plus a ledger line, not a simulated incident with response actions (contrast the `INCIDENT_PLAYBOOKS` fire playbook in [[lat.md/runner-scripts#Emergency response playbooks]]).
- **Double docking is uncalibrated.** The same hazard cuts book value 10 % in `recordBinEntry` *and* applies a 35 % `smoke_damaged` haircut in `settledLotPriceCents` (`market-sale-paths.ts:22-37,140-192`). Because the sale path uses `lot.valueCents` as its settled-value basis (`:144-146`), it is unclear whether the 10 % and 35 % compound, overlap, or are subsumed by the market-price cap. No test asserts the total realised haircut or its counterfactual against a clean lot.
- **The entry path is bypassable and the score is caller-controlled.** The loss fires only via `bin_entry`; `manage_storage enter_bin` has no loss (`registry/storage.ts:386-424`), and `grainTemperatureC` defaults to 20 °C (`operations.ts:484-487`), so omitting temperature can push the index below 60 and erase the loss entirely.
- **The threshold is high and unproven in a season.** At the default 20 °C the index is `(moisture−14)·hours·0.02`, so a 20 %-moisture lot needs > 500 wet-holding hours and a 25 % lot > 273 hours before any loss occurs — roughly 11–21 days of wet storage. `wetHoldingHours` only starts at `store_grain` for over-moisture lots (`registry/storage.ts:1250-1285`). No fixed-seed driver ever produces this state (see [stage 7](stage-7-profit.md)).

## How to fix

1. Add a bounded physical loss to `recordBinEntry` (reduce `lot.quantity` by a published `BIN_DUST_FIRE_BUSHEL_LOSS_SHARE`, re-price value from the remaining dry matter) alongside the grade change, and emit a seeded `dust_fire` incident through `openIncident` / the fire playbook so the event is visible in `buildObservation` alerts.
2. Publish one authoritative haircut: either keep the 10 % book cut and drop the separate `smoke_damaged` sale discount, or remove the direct value cut and let the 35 % grade dock do the work. Add a seeded test asserting the realised cash difference between a clean and a smoke-damaged lot from the same lot basis.
3. Require an explicit `grainTemperatureC` (or a stored probe) for `bin_entry`, and lower/recalibrate `BIN_DUST_FIRE_LOSS_THRESHOLD` against a measured distribution of wet-holding outcomes so the hazard is reachable within a 365-day season.

## Evidence

Source-verified: `bin-entry.ts:30,33,87-130`; `operations.ts:484-488`; `registry/storage.ts:386-424,1250-1285`; `market-sale-paths.ts:22-37,140-192`; `engine/markets.ts:529-534`; `crop-quality.ts:798-807`; `tests/unit/runner/caveat-fixes.test.ts:164-177`; [[lat.md/runner-scripts#Emergency response playbooks]] (source `engine/emergency-response.ts#INCIDENT_PLAYBOOKS`). Runtime probe unavailable (environment EIO), see folder README.
