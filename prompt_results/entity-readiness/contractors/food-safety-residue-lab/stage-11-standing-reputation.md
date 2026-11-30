# Stage 11: Standing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, `get_food_safety_status`. |
| Exported schema | No standing/counterparty argument on lab tools. |
| Registration / availability | Registered once; no reputation tool in the lab module. |
| Handler / dispatcher | Handler calls `recordViolation(feeState, {kind:'residue_test'})` (:179) but does not write buyer/counterparty standing. |
| Engine mutation | Compliance violation record only; no `COUNTERPARTY`/`counterpartyKind` band change found in the lab path. |
| Scheduler / Night caller | None. |
| Persisted state / invariants | Violation record persists; standing state unchanged. |
| Observation / alert | `get_food_safety_status` discloses residue and block state, not a reputation dividend. |
| Ledger / NAV settlement | Fine posts to cash; no standing-derived discount. |
| Exact source symbols | `food-safety-residue-lab.ts#runResidueTest:176-180`; `compliance.ts#recordViolation`. |

## Stage-specific reality

A failed residue test or traceability breach does not move buyer standing or reputation bands in the current source — the lab relationship is **standing-neutral**. The only reputation-adjacent effect is a compliance violation record, which has no live caller that changes a counterparty band. This is explicitly flagged rather than treated as a defect: no path lets a failed test silently improve standing.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No standing write in lab path | `food-safety-residue-lab.ts:176-180` (violation only) | source-verified | full (neutral, disclosed) |
| No caller-supplied standing bypass | handler imports/schema | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None; standing-neutrality is disclosed explicitly as required by the prompt.

## Stage verdict

The lab relationship is standing-neutral; no reputation effect is claimed or minted.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
