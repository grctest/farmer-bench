# Stage 8 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value specific, non-destructive and recoverable without minting cash or nutrients?

## Evidence matrix

| Failure | Behaviour | Destructive? | Recovery |
|---|---|---|---|
| Overflow | Excess clamped, 8,000c fine once per episode, notice (`manure-storage.ts:577-616`) | Excess lost; cash charged | Haul/compost to clear the mark |
| Missed collection | Night notice; waste duty/fine (`waste-system.ts#advanceWasteNightTick`) | No | `collect_waste` |
| Expired dead-stock deadline | Severity-scaled deadline, regulator notice/fine (`waste-system.ts:359`) | No | Dispose promptly |
| Setback breach | Reduced efficacy, `manure_runoff` recorded | No | Move/incorporate |
| Winter ban | Half efficacy (unless state variance), `manure_window` recorded | No | Wait or obtain variance |
| Insufficient spreader capacity | Not modelled (declared) | n/a | n/a |
| Caller-forged nutrient value | Profile-derived; `animal_unit_capacity` echoed as ignored | No | none |
| Register duplicate/cap/no cash | `ALREADY_CONTAINED`/`RECORD_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS` (`:360-369`) | No | Free a slot, new id, raise cash |

## Trace

1. Money/nutrients move only on accepted paths; refusals return the original state.
2. Breaches are priced and recorded.
3. Recovery is a tool or a later day.

## What holds

- Specific, non-destructive refusals; no mint.
- Violations recorded.

## Gaps

- Spreader capacity unmodelled (declared).
- Overflow loss under-priced (MNP-STK-04).

## Finding links

MNP-STK-04 (Low).
