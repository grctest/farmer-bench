# Stage 4 — Compounding

## Stage verdict: Partially functional

Night compounding posts capped geometric fines, neighbour complaints and `disposal.avian` outbreaks, but the whole mechanism is off in the default `standard` ruleset.

## Scope

Trace Night fines, cap, neighbour complaints, outbreak probability, cash clamping and ruleset behavior.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | Night finance system, `get_observation` for notices | source-verified |
| Provider schema/fallback/aliases | read-only notices | source-verified |
| Dispatcher validation | night is non-interactive; actions committed before `end_phase` | source-verified |
| Handler | none (night pass) | source-verified |
| Engine | `advanceDisposalCompounding` (livestock-husbandry.ts:1152-1250) enables only for `realism_v1` or `extendedSystems.enableDisposalCompunding===true`; `disposalCompoundCharge` caps at 30,000¢ and outbreak at 0.25; fine clamped to available cash; complaint via `recordNeighbourComplaint`; outbreak draws on `disposal.avian` | source-verified |
| Night caller | `disposalCompoundingNight` (finance/lifecycle-night.ts:37) registered in `createFinanceSystem` (finance-system.ts:130), called from `runTick` | source-verified |
| RNG | `disposal.avian` in `src/farmbench/core/rng.ts#RNG_STREAMS` | source-verified |
| Persisted state/invariants | notices deduplicated by id; balanced postings; `assertLedgerBalanced` | source-verified |
| Observation | `DISPOSAL_COMPOUND` notice with days late | source-verified |
| Ledger/NAV/scoring | `fines`/`cash` postings; neighbour standing adjustment | source-verified |

## Positive path

In `realism_v1`, an overdue carcass accrues a capped nightly fine, docks neighbour standing and may seed an `enteric` outbreak on the isolated stream.

## Negative/guard path

In default `standard` runs `advanceDisposalCompounding` returns state unchanged, so no compounding charge or pathogen risk exists.

## Findings

- **DS-D (Medium):** make the comparability decision in `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` — either promote the Night opener into the standard set with a golden update, or require `enableDisposalCompounding:true` in the scenario contract and surface a `get_run_config` warning when absent.

Source label: source-verified throughout. No runtime probe was run.
