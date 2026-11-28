# Verification — corn early hybrid

| Scope | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | source-verified; runtime not re-probed |
| Technical support | **Partially functional** | source-verified gates; runtime not re-probed |
| Economic viability | **Not verifiable** | no fixed-seed A/B probe for this entity |

## Seven gates

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | distinct `corn_early` row, SKU and narrow aliases; one entry per tool |
| Reachable | Pass | standard phase/capacity/cash gates; no hidden early-corn predicate |
| Executed | Pass | work orders bind machine/operator and mutate stand/soil state |
| Effective | Partial | identity/GDD/ceiling distinct; planting slopes and storage flag inherited (CE-01/CE-02) |
| Observable + recoverable | Pass | get_field_status publishes stage, frost exposure and next tool |
| Settled + durable | Pass | graded lot and settled price survive ticks |
| Repeatable + economical | Not verifiable | no early-vs-full-season A/B; maturity claim is delta-based (CE-04) |

## Symbols opened and callers searched

Opened: catalog/crops.ts, schemas.ts, seed-populations.ts, corn_early.json, varieties.ts, specialty-contracts.ts, phenology.ts, timing-curves.ts, yield.ts, crop-nutrients.ts, nutrient-demand.ts, harvest.ts, harvest-moisture.ts, postharvest.ts, crop-completion.ts, crop-quality.ts, drying.ts, storage-logistics.ts, calibrated-finance.ts, market-sale-paths.ts, tick.ts, scoring.ts, invariants*.ts, observability.ts

Callers searched: isStorageSensitiveCrop, timingSlopeForCrop, TIMING_CROP_ALIASES, waterStressCropIdFor, grainProfileForCrop aliases, settledLotPriceCents, RMA_CROP_PROFILES.corn_early

## Now-fixed items

- The grain-handling profile alias to `corn` is **live and complete** (`postharvest.ts:167`, `crop-completion.ts:374,425`); there is no missing-profile default.
- `MULCH_BONUS_CROPS` includes `corn_early` and is consumed (`timing-curves.ts:1074`, `crop-completion.ts:894`) — earlier caution resolved.
- Every outlet calls `settledLotPriceCents`; caller-controlled pricing is **fixed**.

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
