# Stage 2 — What the dealer actually does versus what it records

**Verdict: Partially functional.** The advice draw is applied to a numeric observation, but the dealer emits no actionable purchase recommendation or quote, and the seller conflict only changes the noise band rather than steering advice toward what it sells.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Single `get_advice` entry; `topic` accepts `price`/`yield`/`cash` fallback. |
| Reachable | Pass | No hidden prerequisite; free source passes the cost and 16 h gates. |
| Executed | Pass (source-verified) | `adviceObservation(source.id, truth, noise)` is called on every paid read. |
| Effective | Partial | Accuracy/bias/noise change the reported number; they never change a purchase, quote, or repair outcome (ED-02). |
| Observable + recoverable | Pass | Result publishes `observation.value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest`, `observationFidelity`. |
| Settled + durable | Pass | No economic settlement for advice; `adviceVisits` increments. |
| Repeatable + economical | Pass | Free and repeatable; low-fidelity draws degrade only the published band. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `get_advice {source?, topic?}`; closed fallback schema (no `sourceId`) | `src/farmbench/tools/registry/info-advice.ts:48-56`; `src/farmbench/tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | One entry, phase `*`, domain `observe`; no `available`/`prerequisite` | `src/farmbench/tools/registry.ts:124, 498-522` | source-verified |
| Handler | Free branch → `advisorAdvice({cashCents, fieldCount})`; paid branch → `adviceObservation` with topic truth from market corn price, field quality×acres, or cash/100 | `src/farmbench/tools/registry/info-advice.ts:84-102, 142-204`; `src/farmbench/engine/advisories.ts:52-71` | source-verified |
| Engine mutation | None to machinery/quote; only `adviceVisits`, owner-hours, optional ledger row (0¢ here) | `info-advice.ts:205-252` | source-verified |
| Scheduler / Night caller | None | `src/farmbench/engine/tick.ts:26-43` | source-verified |
| Persisted state + invariants | `infoNetwork.adviceVisits`; no invariant consumes advice | `src/farmbench/engine/state/types.ts:231`; `src/farmbench/engine/state/invariants.ts:89` | source-verified |
| Observation / alert | `AdviceObservation` carries `value`, coarse `errorBand`, published accuracy/bias/conflict; hidden `truth` withheld | `src/farmbench/engine/info-network.ts:274-328` | source-verified |
| Ledger / NAV settlement | No cash or NAV effect for the 0¢ dealer source | `info-advice.ts:205-224`; `src/farmbench/engine/scoring.ts:461-505` | source-verified |
| Bias / conflict application | `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`; conflict only enters `adviceQualityMultiplier` via `adviceConflictDiscount` (0.9) and the published flag | `src/farmbench/engine/info-network.ts:309-327, 331-357` | source-verified |

## Full trace

`invokeTool` → `get_advice.invoke`. With `source: 'equipment_dealer'` and a topic, truth is chosen at `info-advice.ts:142-154`, noise is a seeded draw on the `advice` stream scaled by `fidelityMultiplier × stalenessMultiplier` (`info-advice.ts:155-203`). `fidelityMultiplier` folds sensor/subscription multipliers, `adviceQualityMultiplier(source.id)` (which includes `adviceConflictDiscount` 0.9), and knowledge flags (`info-advice.ts:176-185`). `adviceObservation` then applies bias 0.2 and spread 0.35 and returns a coarse published error band (`info-network.ts:297-328`). A low-accuracy/high-bias roll therefore degrades the observation, satisfying that half of stage 2.

The other half fails: the output is a number about corn price / field quality / cash. There is no recommendation to buy new versus used, no quote, no machine id, and no `enablingTool` pointing at `buy_machine`. `advisorAdvice` on the free branch returns generic cash/equipment strings (`advisories.ts:58-70`) and never mentions the dealer or a purchase. `sellsRecommendation` sets `conflictOfInterest` and lowers `observationFidelity` but does not tilt the read toward a machine the dealer sells; `adviceSource` and `adviceObservation` have no concept of a sold product. No handler downstream consumes `AdviceObservation` to change a purchase, quote, or repair outcome. **Finding ED-02.**
