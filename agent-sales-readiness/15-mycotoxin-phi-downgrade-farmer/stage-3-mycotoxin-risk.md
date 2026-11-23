# Stage 3 — Mycotoxin risk

The persona's core wet-holding assumption: does holding wet grain raise a mycotoxin risk that reaches grading and payment? **The helper is live but its penalty is effectively unreachable.** `mycotoxinRiskIndex` has three production callers and genuinely flips a lot to `sample` at risk ≥ 50 on the sell paths, but the index's calibration puts that threshold roughly 7–17 days of warm wet holding away — far past the 24–48 h short-term holding window — and silo-heating/spoilage prices the lot much earlier. Wet holding therefore costs money, but through the Night shrink path, not through the documented `mycotoxinRiskIndex → sample grade at sale` mechanic. This is the central break in the persona's edge.

## What works

- `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:411-431`) is a real bounded 0–100 index: `min(100, (moisture−14)·(temp−10)·storageHours·0.002)`. It has live callers, not just tests: `sell_spot` (`src/farmbench/tools/registry/markets.ts:428-432`), `settle_elevator`/haul (`src/farmbench/tools/registry/logistics.ts:718-722`), `binDustFireRisk` (`src/farmbench/engine/bin-entry.ts:36-46`), plus engine market nightly risk notices (`src/farmbench/engine/market-system.ts:252`) and public re-exports (`src/farmbench/public/engine.ts:629`). [[lat.md/marketing-channels#Elevator and freight]]
- On `sell_spot` the risk *does* reach grade: `mycotoxinSuspect = risk >= 50` sets `effectiveGrade = 'sample'` (`markets.ts:433-436`), which is passed as `grade` to `settledLotPriceCents` (`markets.ts:469-473`), and `sample` is a 15% haircut (`src/farmbench/engine/market-sale-paths.ts:36`). The same wiring is duplicated in `logistics.ts:723-724,728+`.
- The lot's wet-holding clock is real state: created at 0 for lots above safe moisture (`src/farmbench/tools/registry/storage.ts:1250-1284`) and advanced nightly by `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:128-177`), invoked from `market-system.ts:162-183`. Invariants validate the fields (`src/farmbench/engine/state/invariants.ts:382-396`). [[lat.md/state-seams#Field and records]]
- Wet grain genuinely costs money elsewhere: `siloHeatingRisk` fires at `moisture > 20 && temperature > 20 && hours > 24` (`storage-logistics.ts:306-321`) and the Night tick applies `siloHeatingLossBu` shrink plus a `SILO_HEATING` notice (`market-system.ts:239-262,301-304`).

## What is broken or missing for an AI agent

- **F-01 — the ≥50 sample-grade threshold is unreachable inside the holding window.** With sell paths assuming 20 °C (`markets.ts:430`, `logistics.ts:720`), `risk = (moisture−14)·10·hours·0.002`. Reaching 50 requires `(moisture−14)·hours ≥ 2500`: at 20% moisture ≈ 417 h (17.4 days), at 28% ≈ 179 h (7.4 days). Corn's catalog `short_term_holding_hours` is 24–48 h and safe storage moisture is 13–15% (`src/farmbench/catalog/data/grain-handling.json:9,18,20`), so the lot is long since spoiled or dried before the mycotoxin downgrade can fire. [[lat.md/crops#Yield and harvest]]
- **The dust/fire analog is even further out.** `binEntryAllowed`/`recordBinEntry` require risk > 60 to set `grade: 'smoke_damaged'` and debit 10% of lot value (`src/farmbench/engine/bin-entry.ts:30-33,87-113`), i.e. `(moisture−14)·hours ≥ 3000` — similarly unreachable.
- **The spoilage path pre-empts the penalty.** `siloHeatingRisk` needs only >20% moisture and >24 h (`storage-logistics.ts:320`), so the loss is realized as Night shrink before a sale could ever see risk ≥ 50. An agent that "avoids holding wet grain" is rewarded, but not for the reason the docs claim, and there is no observable risk number to act on (stage 1).
- **The `silo_heating` event is a proposal, not live.** `SILO_HEATING_EVENT_PROPOSAL` (`storage-logistics.ts:353-369`) is a documented chunk proposal; only the notice/shrink path is wired. [[lat.md/events-markets#Events]]

## How to fix

- Recalibrate `mycotoxinRiskIndex`'s 0.002 coefficient (or the sell-path ≥50 / bin >60 thresholds) so a wet lot crosses `sample` inside the catalog 24–48 h holding window at realistic 20–28% harvest moisture; add a property test that a 28%-moisture lot held 48 h reaches `sample`.
- Decide explicitly whether wet-held grain should be penalized via grade (sell spot) or via Night shrink (silo/spoilage) and make one path authoritative so the loss is not double-counted or invisible.
- Expose `mycotoxinRiskIndex` and `wetHoldingHours` in the lot observation (stage 1 fix) and wire the proposed `silo_heating` event or delete the proposal doc.

## Evidence

Source-verified caller traces: `drying.ts:411-431`; `markets.ts:428-436,469-473`; `logistics.ts:718-724`; `bin-entry.ts:36-46,87-113`; `market-system.ts:162-183,239-262`; `storage-logistics.ts:128-177,306-321,353-369`; `storage.ts:1250-1284`; `grain-handling.json:9,18,20`; `market-sale-paths.ts:36`. Probe: the single seed-1 run used the scripted driver (one harvested lot), which does not practice wet holding, so it cannot evidence this path (folder README, F-07).
