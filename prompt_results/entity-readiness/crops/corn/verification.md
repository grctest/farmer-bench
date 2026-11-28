# Verification — corn (field)

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct catalog rows, varieties and SKUs; one tool entry per action |
| Reachable | Pass | standard phase/capacity/cash gates; no hidden corn predicate |
| Executed | Pass | work orders bind machine/operator and mutate crop/soil state |
| Effective | Partial | yield, grade and sale live; storage-sensitive flag does not propagate (CR-01) |
| Observable + recoverable | Pass | get_field_status publishes stage, stress, forecast and next tool |
| Settled + durable | Pass | graded lot, receivable and NAV survive ticks |
| Repeatable + economical | Not verifiable | no fixed-seed corn A/B; advisory helpers and low-provenance magnitudes (CR-03/CR-08) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, four crop JSONs, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, harvest.ts, harvest-moisture.ts, machinery.ts, crop-quality.ts, grade-discounts.ts, market-sale-paths.ts, elevator.ts, drying.ts, storage-logistics.ts, market-system.ts, tick.ts, scoring.ts, invariants*.ts, observability.ts

Callers searched: isStorageSensitiveCrop, settledLotPriceCents, MULCH_BONUS_CROPS, continuousCornYieldFactor, waterStressFactor (no caller), lodgingLossFactor (test only), advanceStoredCropQuality

## Now-fixed items

- The prompt's `MULCH_BONUS_CROPS` caution is **resolved**: corn, corn_early, soybean and winter_wheat are in the set (`timing-curves.ts:1066-1075`) and it is consumed at `crop-completion.ts:894`.
- Earlier caller-controlled sale pricing is **fixed**: every outlet calls `settledLotPriceCents` (`market-sale-paths.ts:205`).
- Proposed-order seed charging with no bound machine/operator is **fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.

## What was NOT verified

No fixed-seed dispatcher probe (not authorized); runtime is **not re-probed** and no tool-call success is claimed. No `bun test`, full check chain, or live model provider was run. No source, test, catalog, config, `lat.md/`, prompt, golden/reference artifact, or folder outside the eight assigned was modified.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Published profiles, handler mutations, settlement and observation wiring | **source-verified** |
| 365-day/1,460-tick horizon, standard ruleset and seed results | **committed-artifact** (`docs/reference/scripted-year-baseline.json`); not proof of this entity |
| Prior audit verdicts and finding IDs | **historical**; re-derived against current source |
| Any fixed-seed dispatcher or sale result | **not present** — no **runtime-probed** evidence |

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
