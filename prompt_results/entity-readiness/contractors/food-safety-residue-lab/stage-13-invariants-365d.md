# Stage 13: Invariants, guard paths and 365-day durability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, sale tools. |
| Exported schema | Closed schemas; result/fee keys forbidden. |
| Registration / availability | Registered once; no shadow entry. |
| Handler / dispatcher | Validation returns `VALIDATION_ERROR`, `UNKNOWN_LOT`; idempotency and fine guards prevent double posting. |
| Engine mutation | Lot result, fine marker and violation record are consistent with withdrawal/lineage state. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs the canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Residue/lot/fine state survives a tick and the year boundary (fine key includes `yearIndex`). |
| Observation / alert | `observe.ts#buildObservation:2377` with `observe-alerts#noticeEnablingTool` publishes state and next tool. |
| Ledger / NAV settlement | Balanced postings; cash from ledger; no money mint found on guard paths. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`. |

## Stage-specific reality

Guard paths fail safely: active withdrawal, positive screen, missing lineage and apiary block all reject at sale and name `get_food_safety_status`; cancellation returns specific non-destructive codes (L-3 is a dead action, not a corruption path). Fee/fine posting is guarded against double charging and cash insufficiency, so no money mint was found in source. Source-level review cannot prove a full 365-day dispatcher run reaches terminal state without a probe; that remains **Not verifiable** rather than a finding.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Invariants asserted across tick | `tick.ts#runTick:80` → `invariants.ts#assertStateInvariants:106` | source-verified | full |
| Guard paths non-destructive | `food-safety.ts#residueSaleEligibility:462`; `cancelResidueTest:274-297` | source-verified | full |
| No money mint in posting guards | `food-safety-residue-lab.ts:168-227` | source-verified | full |
| 365-day terminal state | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **L-1 (Low)** / **L-3 (Low)** — documentation mismatch and dead cancel action; neither is an invariant breach.

## Stage verdict

Invariant wiring and guard paths are present and safe; full-season runtime durability is not claimed without a probe.

Legend: **source-verified** = direct read of current `src/`; **source-derived** = consequence of source, not executed; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
