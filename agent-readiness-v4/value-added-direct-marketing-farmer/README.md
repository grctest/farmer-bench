# Value-added processing + direct-marketing farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can buy/grow raw lots, run wash/pack and processing lines, manage shelf life, and sell finished goods through direct/specialty channels over a 365-day season. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: postharvest and processing line capital, raw-lot identity, `process_harvest_lot`/`process_value_added_batch`, daily capacity, shelf life/expiry, direct/CSA/food-hub and specialty sale paths, collections, food-safety/traceability gates, and NAV/profit (`prompts/10-value-added-direct-marketing-farmer.md` §3).
- Out of scope: broad-acre grain elevator business, deep livestock, certification depth, land expansion, home life and succession.

## Method

1. Read `prompts/10-value-added-direct-marketing-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed. Full-season probes were not re-run; a light seed-1 probe confirmed relevant tool registration. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` and `docs/reference/scripted-year-baseline.json` for the profitability finding.

## Fresh bottom line

The post-harvest/processing loop is **now sellable and invariant-safe**, and the post-v3 pass closed the most severe defects. Confirmed **FIXED since v3**: fractional finished-good lots no longer crash the dispatcher — `outputKg = Math.max(1, Math.round(consumedKg * profile.yieldRatio))` (`src/farmbench/engine/value-added-processing.ts:411`) and `keptKg = Math.round(...)` (`src/farmbench/engine/postharvest.ts:216`) satisfy the integer-quantity invariant (v3 F-13); the postharvest line's NAV haircut is gone (`resaleValueCents: profile.capitalCents`, `postharvest.ts:165`, F-08); a `VALUE_ADDED_CHAIN` with cleanout/label/traceability/withdrawal/sell duties is registered in `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:360-422`) and processed goods are residue-tested (`src/farmbench/engine/food-safety.ts:44`, F-10 largely fixed); the published reference flags are bidirectionally verified against recomputed profit (2/3 profitable, seed 1 unprofitable) — N-3 remains PARTIAL.

Genuinely **still-open**: no public producer fills the raw-meat collect bucket (F-02, `src/farmbench/tools/livestock/registry-livestock.ts:234,608,645`); `place_limit_order` remains a notice-only `OK` with `fillSimulated:false` (F-06, `src/farmbench/tools/registry/markets.ts:232,267`); specialty gates still accept caller `passedSpec` without a persisted identity (F-05 residual, `markets-specialty.ts:771`); `send_to_processing` keeps its misleading name (F-12); `lat.md/crop-operations.md:51` still claims graded lots are zero-quantity (F-14); and canning/freezing raw-input reachability is not probe-verified (N-1). No REGRESSED defects.

Verdict: the finished-good lifecycle chain is now real and sells for cash; remaining gaps are raw-supply reachability, a no-op order tool, and documentation drift.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-13 | Critical | FIXED | Finished/postharvest lots quantized to safe integers; phase-close crash gone. |
| F-01 | Critical | FIXED | `sell_product`/`sell_direct` settle finished-good lots. |
| F-02 | High | still-open | Raw-meat `collect` still dead; no public producer of `produce`/milk kg lots. |
| F-03 | High | FIXED | Shelf-life decay runs on owner-only Night passes; expiry gates sale. |
| F-04 | High | FIXED | Finished goods valued from processing-line price, not raw value/kg. |
| F-05 | High | PARTIAL | State-derived identity via `sample_lot`; caller `passedSpec` residual remains. |
| F-06 | Medium | still-open | `place_limit_order` still `OK` with `fillSimulated:false`, no cash effect. |
| F-07 | Medium | FIXED | Value-added enterprise visible to observation/levers. |
| F-08 | Medium | FIXED | Postharvest line capital booked at full resale (no 50% NAV haircut). |
| F-09 | Low | FIXED | `get_value_added_status` fallback schema present. |
| F-10 | Medium | PARTIAL | `VALUE_ADDED_CHAIN` registered + processed goods residue-tested; traceability still shallow. |
| F-11 | Medium | FIXED | Processing capacity enforced per day, not per call. |
| F-12 | Low | still-open | `send_to_processing` name still misleads about finished-good processing. |
| N-1 | High | PARTIAL | Curing reachable; canning/freezing not probe-verified; raw supply gaps. |
| N-2 | High | FIXED | `processHarvestLot` mints a separate positive-quantity graded lot. |
| N-3 | High | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no value-added payback band. |
| F-14 | Low | still-open | `lat.md/crop-operations.md:51` still says graded lots are zero-quantity. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — value-added/postharvest status, lots, levers |
| [stage-2-raw-supply.md](stage-2-raw-supply.md) | Raw supply — lot identity, collect gaps, grade |
| [stage-3-capital.md](stage-3-capital.md) | Line builders, NAV, daily capacity |
| [stage-4-processing.md](stage-4-processing.md) | Batch processing, yield, integer lots, settlement |
| [stage-5-shelf-life.md](stage-5-shelf-life.md) | Night expiry, haircut, storage, 365-day horizon |
| [stage-6-marketing.md](stage-6-marketing.md) | Direct/CSA/specialty channels, contracts, collections |
| [stage-7-profit.md](stage-7-profit.md) | Cash sale path, line payback, published reference flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes the dispatcher or blocks the strategy outright.
- **High** — destroys value, leaves a sub-tree unreachable, or misleads the dominant path.
- **Medium** — partial wiring or unpriced constraints.
- **Low** — naming/schema/doc drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.
