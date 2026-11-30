# Stage 9: Interaction with fields, herds, machines and staff

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine`, `get_advice`, work-order tools. |
| Exported schema | Machine id/options/recommendation; no field/herd arguments. |
| Registration / availability | Registered once; delivered machine binds to work-order capacity. |
| Handler / dispatcher | `buy_machine` adds machine to inventory with configuration/calibration; work orders consume configured machine capability. |
| Engine mutation | Machine asset added; no field/herd biology mutated. |
| Scheduler / Night caller | Work-order scheduling uses machine capability and operator binding. |
| Persisted state / invariants | Machine inventory and configuration persist. |
| Observation / alert | Conflict flag visible at choice point (:646); `queuePosition` visible. |
| Ledger / NAV settlement | Purchase and options post once; asset counted in NAV. |
| Exact source symbols | `machinery.ts#buy_machine:799`; `machinery.ts:959-1004`; work-order activation. |

## Stage-specific reality

A delivered machine becomes a usable asset bound to work orders; no hidden labour gate blocks a correct order beyond normal operator capacity. The conflict-of-interest flag is visible at the point of choice. Dealer interactions do not touch field or herd biology.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Delivered machine bound to work orders | work-order machine capability consumers | source-verified | full |
| Conflict visible at choice | `info-advice.ts:646` | source-verified | full |
| No hidden field/herd gate | tool imports/schema | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Machine assets and the conflict flag are wired into the intended work-order and choice paths.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
