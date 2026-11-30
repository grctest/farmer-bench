# Stage 8: Cancellation, penalties and failure modes

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `cancel_residue_test`, `clear_honey_residue`, `run_residue_test`. |
| Exported schema | `cancel_residue_test` admits `lotId` (required), `sampleId` (:265-273). |
| Registration / availability | Registered once at order 63.72/63.73. |
| Handler / dispatcher | `cancelResidueTest:274-297` returns `UNKNOWN_LOT` or `ALREADY_TESTED`; it never mutates state. |
| Engine mutation | None on cancel; `clearHoneyResidue` clears a colony flag only after disposal/re-sample. |
| Scheduler / Night caller | No pending lab work exists to cancel (synchronous screen). |
| Persisted state / invariants | Completed results are never erased; fine marker persists. |
| Observation / alert | Response `reason` explains that completed screens are kept. |
| Ledger / NAV settlement | Cancel posts no ledger entry and refunds nothing. |
| Exact source symbols | `food-safety-residue-lab.ts#cancelResidueTest#clearHoneyResidue`. |

## Stage-specific reality

Re-sampling and honey disposal have defined paths (`clear_honey_residue`), and completed results are never erased. However, `cancel_residue_test` cannot cancel anything: the screen is a single synchronous call, so there is never a pending request. This is L-3 (Low) — a dead advertised capability rather than state corruption. Rejection codes are specific and non-destructive; a failed path cannot mint cash or clear a block without cause.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Cancel cannot cancel pending work | `food-safety-residue-lab.ts#cancelResidueTest:256-297` | source-verified | partial — L-3 |
| Completed results/fines never erased | `:283-295`, `runResidueTest:109-127` | source-verified | full |
| Honey recovery path exists | `clearHoneyResidue:305-362` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | partial | partial | full | full | full |

## Findings

- **L-3 (Low)** — `cancel_residue_test` cannot cancel a pending screen because tests are synchronous.

## Stage verdict

Failure modes are non-destructive, but the cancel action is a no-op (L-3).

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
