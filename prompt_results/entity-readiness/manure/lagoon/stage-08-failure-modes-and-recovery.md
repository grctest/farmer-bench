# Stage 8 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value specific, non-destructive and recoverable without minting cash or nutrients?

## Evidence matrix

| Failure | Behaviour | Destructive? | Recovery |
|---|---|---|---|
| Overflow | Excess clamped, 18,000c fine once per episode, `MANURE_OVERFLOW` notice (`manure-storage.ts:577-616`) | Excess mass lost; cash charged | Haul/compost to clear the mark |
| Missed collection | Night notice; waste duty/fine (`waste-system.ts#advanceWasteNightTick`) | No | `collect_waste` |
| Expired dead-stock deadline | Severity-scaled deadline, regulator notice/fine (`waste-system.ts:359`) | No | Dispose promptly |
| Setback breach | Allowed at reduced efficacy, `manure_runoff` recorded | No | Move/incorporate |
| Winter ban | Half efficacy (unless a state variance), `manure_window` recorded | No | Wait or obtain variance |
| Insufficient spreader capacity | Not modelled (declared in the tool description) | n/a | n/a |
| Caller-forged nutrient value | Derived from profile/bands; `animal_unit_capacity` echoed as ignored | No | none |
| Register duplicate/cap/no cash | `ALREADY_CONTAINED` / `RECORD_CAP_EXCEEDED` / `INSUFFICIENT_FUNDS` (`:360-369`) | No | Free a slot, new id, raise cash |

## Trace

1. Money/nutrients move only on accepted paths; refusals return the original state.
2. Breaches are priced and recorded, never silently dropped.
3. Recovery is a tool or a later day.

## What holds

- Specific, non-destructive refusals; no cash or nutrient mint.
- Violations are recorded for inspection.

## Gaps

- Spreader capacity unmodelled (declared).
- Overflow loss under-priced (MNP-LAG-04).

## Finding links

MNP-LAG-04 (Low).
