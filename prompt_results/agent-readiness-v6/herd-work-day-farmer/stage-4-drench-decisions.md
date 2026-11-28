# Stage 4 — Drench decisions

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts#herdWorkToolEntries; schema: sessionId, product/product_id, optional fecEpg/daysSinceFec (echoed in ignoredArgs) | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | runDrenchDecision (engine/herd-work.ts:333+), drenchEfficacy (engine/livestock-husbandry.ts), recordTreatment/withdrawalTicksRemaining (livestock-health.ts); Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Derived FEC fallback, efficacy, compounding resistance, treatment record, withdrawal ticks | source-verified |
| Observable and recoverable | Partially functional | Session result + gap notices; source symbols: tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Settled and durable | Partially functional | Withdrawal propagates to livestockSaleGate; state/invariants: Treatment seam persisted; sale gate consumes withdrawal | source-verified |
| Repeatable and economical | Partially functional | fecEpg/daysSinceFec caller values are echoed as ignored (registry:180-190) so fabricated FEC cannot bypass the derived decision. withdrawalTicks is hard-coded Math.round(14*4)=56 (herd-work.ts:367) despite TREATMENT_PRODUCT_RULES being consulted for species compatibility (:333-338) (HW-03). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_herd_work action=drench (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | sessionId, product/product_id, optional fecEpg/daysSinceFec (echoed in ignoredArgs) | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | runDrenchDecision (engine/herd-work.ts:333+), drenchEfficacy (engine/livestock-husbandry.ts), recordTreatment/withdrawalTicksRemaining (livestock-health.ts) | source-verified |
| Engine mutation | Derived FEC fallback, efficacy, compounding resistance, treatment record, withdrawal ticks | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | Treatment seam persisted; sale gate consumes withdrawal | source-verified |
| Observation / alert | Session result + gap notices | source-verified |
| Ledger / NAV settlement | Withdrawal propagates to livestockSaleGate | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

fecEpg/daysSinceFec caller values are echoed as ignored (registry:180-190) so fabricated FEC cannot bypass the derived decision. withdrawalTicks is hard-coded Math.round(14*4)=56 (herd-work.ts:367) despite TREATMENT_PRODUCT_RULES being consulted for species compatibility (:333-338) (HW-03). source-verified.

## Findings touching this stage

- **HW-03 [Low, OPEN]** — Drench withdrawal ticks are a hard-coded constant

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
