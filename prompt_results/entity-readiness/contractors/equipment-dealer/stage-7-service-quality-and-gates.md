# Stage 7: Service quality and gates

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(topic=equipment)`, `buy_machine`. |
| Exported schema | `topic=equipment` with `source=equipment_dealer`; `recommendationId` on purchase. |
| Registration / availability | Registered once; recommendation gate live in `buy_machine`. |
| Handler / dispatcher | `dealerEquipmentRecommendation:37-80` computes `fidelity`, `preferredNew`, quality-ranked stock and `confidence`. |
| Engine mutation | Options and calibration kit change machine state/weight at purchase (`buy_machine:799`); calibration reaches work-order bounds via configured machine state. |
| Scheduler / Night caller | Work orders consume configured machine capability. |
| Persisted state / invariants | `AdviceRead.recommendation` and machine configuration persist. |
| Observation / alert | `conflictOfInterest`, `confidence`, `enablingTool:'buy_machine'` in tool data (:646-649). |
| Ledger / NAV settlement | Purchase and options post once. |
| Exact source symbols | `equipment-advice.ts#dealerEquipmentRecommendation:57`; `machinery.ts:959-1004,1245-1249`. |

## Stage-specific reality

The 0.65/0.20 draw is applied through `fidelity`/`confidence`, and factory options/calibration kits change machine state at purchase with a live work-order consumer. However, the seller conflict is a hard `bias > 0.15 && accuracy >= 0.6` branch (M-3): the biased dealer always prefers new machines, so the conflict does not behave as a graded bias draw. A poor draw changes `confidence` and the chosen new machine, but never switches to used stock for this source.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Accuracy/bias draw applied | `equipment-advice.ts:54-76` | source-verified | full |
| Conflict is a hard branch | `equipment-advice.ts:57` | source-verified | partial — M-3 |
| Recommendation changes purchase | `machinery.ts:959-1004` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **M-3 (Medium)** — Seller conflict is a hard new/used branch, not a graded bias draw.

## Stage verdict

Quality mechanics are live, but the seller-conflict behavior is deterministic rather than a draw.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
