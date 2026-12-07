# Stage 5 - Waste duty gate

Does the waste system levy a real cost or standing hit when cull flowers are left unmanaged, and is
`WasteDutyKind` extended for a flower-cull duty?

## Gate verdict

**Partially functional.** Waste duties charge real cash and standing, but there is no flower-cull
duty; the route is a generic inspection only.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Duty kinds | 11 kinds, none flower-specific | `src/farmbench/engine/waste-system.ts:78-104` | source-verified |
| Duty costs | real cents per kind | `waste-system.ts:109-122` | source-verified |
| Cash posting | `utilities` debit / `cash` credit | `waste-system.ts:172-190` | source-verified |
| Standing hit | `wasteStandingHit(missed)` | `waste-system.ts:425-431`, `:1044` | source-verified |
| Inspection | samples `WASTE_DUTY_KINDS` | `waste-system.ts:630-676`, `:92-104` | source-verified |
| Flower duty | absent | - | not found |

## What works

- Missed duties debit cash and reduce standing; the duty cost is no longer advisory.

## What is broken

- Unmanaged cull flowers are not a duty, so leaving them has no cost or standing hit unless some
  other sampled duty is missed (F60-03). The `dead_stock` duty is for animal carcasses.

## Fix

Add a `flower_cull` waste duty (or route flower cull through an existing organic-waste duty) with a
published cost and standing consequence.
