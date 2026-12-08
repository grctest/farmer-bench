# Stage 4: Drench decisions

Whether a drench decision uses persisted FEC data, computes efficacy and resistance, records a withdrawal, and cannot be driven by fabricated caller inputs.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_herd_work action=drench sessionId product` (`tools/registry/herd-work.ts:176-222`). |
| Reachable | Verified | Session must be `drench`, incomplete and due; product must be in `TREATMENT_PRODUCT_RULES` and species-compatible (`engine/herd-work.ts:455-473`). |
| Executed | Verified (symbol) | `runDrenchDecision` (`:443-557`). |
| Effective | Verified | FEC and days come from `parasiteProgramme` or a completed diagnostic task (`tools/registry/herd-work.ts:25-76`); caller `fecEpg`/`daysSinceFec` are echoed as ignored (`:180-190`). Efficacy/rotation/refugia come from `drenchEfficacy` (`engine/livestock-husbandry.ts:949-990`). |
| Observable | Verified | Returns `efficacy`, `resistanceRisk`, `resistance`, `rotated`, `withdrawalTicks`, residue-tested products. |
| Settled | Verified | Appends a `TreatmentRecord` with the product's default withdrawal (`engine/herd-work.ts:506-514`). |
| Repeatable | Verified | Completed session returns `ALREADY_CONTAINED`; resistance accumulator bounded 0..1 (`:496-499`). |

## Trace

- Public tool/action: `manage_herd_work action=drench`.
- Registration/availability: livestock domain; operator gate.
- Handler: `runDrenchDecision`.
- Engine mutation: session completion, `drenchResistance`, `lastDrenchProduct`, `herd.treatments`.
- Scheduler/Night caller: withdrawal read by `livestockSaleGate`.
- Persisted state/invariants: `HerdWorkState`, `TreatmentRecord[]`.
- Observation/alert: status resistance map.
- Ledger/NAV: overtime charge only.
- Source symbol: `src/farmbench/engine/herd-work.ts#runDrenchDecision`.
- Evidence class: source-verified.

## Verdict

Partially functional. Fabricated FEC cannot bypass the decision, but the treatment is recorded whole-herd with no individual scope (HW-07), so one dosed animal blocks the entire herd's sales.
