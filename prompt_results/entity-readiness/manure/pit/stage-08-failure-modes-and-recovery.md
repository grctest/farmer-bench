# Stage 8 - Failure modes and recovery

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Are overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value each rejected specifically, non-destructively and recoverably without minting cash or nutrients?

## Evidence matrix

| Failure | Behaviour | Destructive? | Recovery |
|---|---|---|---|
| Overflow | Night clamps excess, posts 12,000c fine once per episode, emits `MANURE_OVERFLOW` (`manure-storage.ts:577-616`) | Loses excess mass (intended); cash charge | Haul/compost to drop below 90% so the mark clears |
| Missed collection | Night notice for a missed pickup; waste duty/fines (`waste-system.ts#advanceWasteNightTick`) | No | `collect_waste` |
| Expired dead-stock deadline | Severity-scaled deadline (`deadStockDeadlineHours`, `:359-...`), regulator notice and fine | No (dead stock already exists) | Dispose/record promptly |
| Setback breach | Application allowed at reduced efficacy, `manure_runoff` violation recorded | No | Apply farther away / incorporate |
| Winter ban | Allowed at half efficacy if not variance-active, `manure_window` violation | No | Wait, or obtain a state variance |
| Insufficient spreader capacity | Not modelled (declared in the tool description) | n/a | n/a |
| Caller-forged nutrient value | Nutrients derive from the species profile and bands; `animal_unit_capacity` is echoed as ignored (`registry/manure.ts:470-478`) | No | none needed |
| Registration over cap / duplicate / no cash | `RECORD_CAP_EXCEEDED` / `ALREADY_CONTAINED` / `INSUFFICIENT_FUNDS` (`:360-369`) | No | Retire or free a slot, use another id, raise cash |

## Trace

1. Money and nutrients only move on accepted paths; refusals return the original state.
2. Breaches are free-will-with-fines: the effect is cut and a violation is recorded, never silently discarded.
3. Recovery is a tool or a later day.

## What holds

- Specific, non-destructive refusals.
- No cash or nutrient mint on any refusal.
- Violations are recorded for later inspection.

## Gaps

- Spreader capacity is not modelled (declared limitation).
- Overflow's clamp loss is unpriced beyond the flat fine (MNP-PIT-04).

## Finding links

MNP-PIT-04 (Low).
