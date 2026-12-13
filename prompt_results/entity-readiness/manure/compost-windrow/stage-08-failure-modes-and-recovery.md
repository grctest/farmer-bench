# Stage 8 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value specific, non-destructive and recoverable without minting cash or nutrients?

## Evidence matrix

| Failure | Behaviour | Destructive? | Recovery |
|---|---|---|---|
| Overflow (host facility) | Excess clamped, fine once per episode, notice (`manure-storage.ts:577-616`) | Excess lost; cash charged | Haul/compost to clear the mark |
| Missed collection | Night notice; waste duty/fine (`waste-system.ts#advanceWasteNightTick`) | No | `collect_waste` |
| Expired dead-stock deadline | Severity-scaled deadline, regulator notice/fine (`waste-system.ts:359`) | No | Dispose promptly |
| Setback breach (compost) | Reduced efficacy, `manure_runoff` recorded (`manure-storage.ts:1064-1085`) | No | Move/incorporate |
| Winter ban (compost) | Half efficacy unless a state variance, `manure_window` recorded (`:1096-1112`) | No | Wait or obtain variance |
| Insufficient spreader capacity | Not modelled (declared for `apply_manure`) | n/a | n/a |
| Caller-forged nutrient value | Nutrients derive from the feedstock profile and finished mass; no caller N/P/K input | No | none |
| Pile/turn/apply refusals | `NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `RECORD_CAP_EXCEEDED`, `ALREADY_CONTAINED`, `PREREQUISITE`, `NOT_READY`, `UNSUPPORTED`, `UNKNOWN_FIELD` (`:872-884`, `:945-953`, `:992-1004`) | No | Follow the named condition |
| Cure labour without cash | Posts anyway (`:657-666`), pushing cash negative into the modelled overdraft | No mint; a debt | Earn cash or borrow |

## Trace

1. Refusals return the original state and are registered codes.
2. Breaches are priced and recorded, never silently dropped.
3. Recovery is a tool, a field choice or a later day.

## What holds

- Specific, non-destructive refusals; no cash or nutrient mint.
- Violations recorded.

## Gaps

- Cure labour is an automatic charge with no cash check (MNP-CMP-04).

## Finding links

MNP-CMP-04 (Low).
