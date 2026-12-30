# Stage 8 — Profit and repeatability

## Scope

Reconcile raw stems, line capital, labour/energy, spoilage, packaging and value-added revenue into
cash, receivables, inventory and NAV; repeat a second batch/sale cycle and a year boundary, keeping
technical support separate from economic viability.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Flow | Posting | Accounts (debit / credit) | Once-key | Source symbol | Evidence |
|---|---|---|---|---|---|
| Raw stems → inventory | harvest cut labour | `labor` / `cash` (or worker wage posting) | per cut key (`postFlowerCutLabour`) | `src/farmbench/engine/crop-completion.ts:1385`, `src/farmbench/engine/labor.ts#postFlowerCutLabour` | `source-verified` |
| Line capital | `buildProcessingLine` | `structures` / `cash` | per build | `src/farmbench/engine/value-added-processing.ts:785` | `source-verified` |
| Post-harvest cost | `processHarvestLot` | `labor`+`utilities` / `cash`; `inventory` / `other_income` premium | per call | `src/farmbench/engine/postharvest.ts:508` | `source-verified` |
| Processing cost | `processValueAddedBatch` | `inventory` / `cash` | `VALUE-ADDED-COST:<batchId>` | `value-added-processing.ts:1140-1165` | `source-verified` |
| Spoilage haircut | `advanceProcessingNight` | `losses` / `inventory` (cash-neutral) | once (`spoiled` flag) | `value-added-processing.ts:1306-1366` | `source-verified` |
| Disposal | `disposeExpiredFinishedGood` | `losses` / `inventory` + `cash` | `value-added-expired-disposal:<lotId>` | `value-added-processing.ts:1413` | `source-verified` |
| Value-added revenue | `sell_product` / `sell_direct` → `sellSpotLot` | `cash` / `crop_sales` (plus channel labour `labor` / `cash`) | per sale | `src/farmbench/engine/markets.ts` (`sellSpotLot`), `market-channels.ts:499`, `markets.ts:1372` | `source-verified` |
| NAV | `computeNav` sums inventory `valueCents`, structures `resaleValueCents`; forced-liquidation haircuts inventory 0.85 / structures 0.5 | — | — | `src/farmbench/engine/scoring.ts:852-890`, `:1164-1166` | `source-verified` |
| Score | `scoreFarmRun(opening, terminal, outcome)` | — | — | `src/farmbench/engine/scoring.ts:1408` | `source-verified` |
| Detailed NAV read | `detailedNavSync` — exported but only used in tests | n/a | n/a | `src/farmbench/engine/state/nav.ts:95`, `tests/unit/runner/zone-tools.test.ts:837` | `source-verified` (F-01) |
| Invariants | `assertValueAddedState`, `assertHistoryAndGradedLots`, `assertCertifications` in the invariant hub | — | — | `src/farmbench/engine/state/invariants.ts:154,168,217` | `source-verified` |

## Repeatability (source-verified)

- Second cycle: `VAL-BATCH-` sequence is a persisted high-water (`batchSequence`), line ids use
  `lineHighWater`, and finished lots are pruned from `batches` only through
  `activeProcessingBatches` (sold/removed lots drop out), so a second batch/day or line rebuild
  does not collide.
- Day capacity resets by the `processedDayKey` (`yearIndex-day`) comparison.
- Year boundary: expiry ordinals use `yearIndex*365 + day`, so expiry, age, and pending alerts
  survive the wrap; `cropYearDeadline` converts ordinals back to a valid `dueYearIndex`/`dueDay`.
- Expected-revenue readout: `get_value_added_status` remains gross of the flower grade haircut
  (VA-16); the actual sale price applies the haircut.

## Unit economics derived from source constants (NOT a run)

Using `PROCESSING_LINES.bouquet` and `FLOWER_NET_WEIGHT_LB_PER_BUNCH.cut_flowers = 0.8`:

- 1 bunch = 0.8 lb = 0.3629 kg. At the catalog `cut_flowers` base price of 650 c/bunch and a
  nominal quality/hours factor of 1.0, raw book value is ≈1,791 c/kg.
- Processing: labour 40 min/kg × 25 c/min = 1,000 c/kg; energy 60 c/kg; packaging optional 3 c/kg.
- Yield 0.92: per finished kg the engine books (raw + cost)/0.92 ≈ (1,791 + 1,063)/0.92 ≈
  3,102 c/kg.
- Register sale price `processed_bouquet`: 4,200 c/kg before any channel premium/grade haircut.
- Gross spread ≈ 1,100 c/kg (≈26%) **before** channel labour (e.g. `direct_local`/`florist_direct`
  per-unit labour minutes) and delivery standing effects.
- This is a provisional, in-code register price (VA-06); it is not a calibrated buyer quote. The
  fixed-seed 365-day run was not executed, so persona profitability is **not established**.

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass |
| Reachable | Pass for the ledger/Night/vendor paths; flower direct channel caveat (VA-11) |
| Executed | Not runtime-probed |
| Effective | Pass — each flow posts once and the score reads persisted truth |
| Observable & recoverable | Pass — `get_balance_sheet`, `get_cash_flow_statement`, `get_nav_breakdown` exist; F-01 leaves `detailedNavSync` as a test-only helper |
| Settled & durable | Pass — once keys + invariants cover the value-added state |
| Repeatable & economical | Technical repeatability source-verified; **economically not established** (no fixed-seed run) |
