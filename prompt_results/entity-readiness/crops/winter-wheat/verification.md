# Verification — winter wheat

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Not functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct row with vernalization and disclosed year_offset=1 horizon |
| Reachable | Fail | default 365-day horizon ends before the year-2 harvest window (WW-01) |
| Executed | Partial | work orders and vernalization integration run, but harvest is unreachable by default |
| Effective | Partial | Ky, spray timing and straw lot live; vernalization is a scaler (WW-03) |
| Observable + recoverable | Pass | vernalization progress, harvestHorizon and enabling tool published |
| Settled + durable | Partial | autumn costs post in year 1; summer revenue is outside the default horizon |
| Repeatable + economical | Fail | no 365-day path to grain/straw revenue; 730 days required (WW-01) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, winter_wheat.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, harvest.ts, harvest-moisture.ts, calibrated-finance.ts, crop-quality.ts, drying.ts, storage-logistics.ts, market-sale-paths.ts, elevator.ts, clock.ts, tick.ts, ledger.ts, scoring.ts, invariants*.ts, observability.ts, registry-work-order-harvest.ts

Callers searched: cropCalendarWindow, advancePhase, vernalizationSatisfied, effectiveGddForDay, diseaseWindowSprayValue, isStorageSensitiveCrop, settledLotPriceCents, setStrawFate

## Now-fixed items

- The prompt's `MULCH_BONUS_CROPS` caution is **resolved**: corn, corn_early, soybean and winter_wheat are in the set (`timing-curves.ts:1066-1075`) and it is consumed at `crop-completion.ts:894`.
- Earlier caller-controlled sale pricing is **fixed**: every outlet calls `settledLotPriceCents` (`market-sale-paths.ts:205`).
- Proposed-order seed charging with no bound machine/operator is **fixed**: `maybeActivateCropWorkOrder` binds or queues and `isBoundWorkOrder` gates seed consumption.
- `vernalizationProgress`/`vernalizationSatisfied` are published in `get_field_status` (`observability.ts:896-934`) — earlier missing-observation concern resolved.
- The cross-year harvest horizon is explicitly disclosed with an enabling tool (`observability.ts:1693-1707`) — discovery gap resolved, reachability gap not.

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
