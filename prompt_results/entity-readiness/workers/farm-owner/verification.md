# Verification - farm owner audit

Date 2026-12-17. Read-only audit of `/workspace/farmer-bench`; no source, test, catalog, configuration or `lat.md/` file was modified.

## Fixed parameters (recorded for every evidence item)

| Parameter | Value | Source |
|---|---|---|
| Seed | `farmbench` | `engine/system-seed.ts#systemSeed` fallback (`context.seed ?? 'farmbench'`) |
| Ruleset | `standard` | `scenario.ts` opening `configId: 'standard'`; `run-config` standard constraints |
| Opening scenario | `standard` | `state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 1460 ticks | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` |
| Entity | `W-owner`, role `owner` | `engine/delegation.ts#ORG_OWNER_ID`, `#orgChart` |

## Method

Source-first: read the design docs named by the prompt (lat.md non-test pages, README/CHANGELOG), then re-derived reality from current code starting at `TOOL_REGISTRY` and following registry -> handler -> engine -> scheduler/Night -> observation -> ledger/NAV -> invariants for each of the 12 owner stages. Prior reports under `prompt_results/entity-readiness/workers/farm-owner/` were consulted only as **historical** context (they preserve OWN-A1..A5 ids); their claims were re-derived independently and are not used to establish current status. Stale files in that folder were replaced by this report.

## What was verified

- Source-verified: owner identity/root role, hire/promote/fire guards, org-chart span, foreman span, owner certification exemption branch, CDL gate, owner fatigue gate, fatigue capacity multiplier, slip coupling, owner hour readouts, payroll separation, injury/illness/recovery for hands, performance/autonomy scoping, observation fields, invariants bounds, and every uncapped/split owner-hour writer listed in OWN-06.
- Committed-artifact: lat.md claims were checked against source and drift is recorded as OWN-15.
- Historical: prior OWN-A1..A5 findings; still true in current source where re-derived (OWN-03/05/08/07/13 correspond).

## What was not verified

- No `bun test`, no check chain (explicitly forbidden by the operator).
- No live model provider, no provider session, no dispatcher probe (no operator authorization for a public-dispatcher probe).
- Therefore no runtime-probed claims: dispatcher success, a fixed-seed 365-day terminal state, season profitability, and `assertStateInvariants` executing on a real run are all marked *not re-probed*.
- Source arithmetic can prove an impossibility (for example the owner's order-work proxy cannot exceed 6 h/day for a single held order, so the 90-point fatigue gate is nearly unreachable from field work); it cannot prove a path succeeds at runtime.

## Evidence-class summary

| Class | Count of stages with at least one claim | Notes |
|---|---|---|
| source-verified | 12 of 12 | Exact symbols cited in each stage doc |
| committed-artifact | 1 (Stage 12, plus OWN-15) | lat.md treated as dated evidence |
| historical | 1 (prior OWN-A report) | Cannot establish current status |
| runtime-probed | 0 | None authorized |

## Limitations

- Line numbers are from the working tree at the audit date and can drift.
- The owner is a synthetic entity (`ORG_OWNER_ID`) with no persisted `WorkerState`; statements about "owner state" always mean `extendedSystems.wellbeing` plus work-order bindings.
- Worker injury/illness were audited as staffing constraints only; owner household life, personal health, retirement, succession and death are out of scope by the prompt.
