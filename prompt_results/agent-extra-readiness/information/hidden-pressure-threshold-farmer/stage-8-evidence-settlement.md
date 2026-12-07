# Stage 8 - Evidence and settlement

Does threshold-driven treatment change yield and cash, not just a notice?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `wildlifeFieldFactor` |
| Reachable | yes | called from agronomy |
| Executed | yes | `wildlifeFieldFactor(field, context.completedClock, seed)` (`src/farmbench/engine/agronomy.ts:1661`) |
| Effective | yes | trailing factor in `fieldPestQuality`; damage capped at 0.18 (`wildlife.ts:530-531`) |
| Observable | yes | `fieldDamageFactor` (`tools/registry/wildlife.ts:199`) |
| Settled/durable | yes | flows into harvest quality/yield settlement |
| Repeatable | yes | seeded |

## Trace

- Damage: `sum(pressure * damagePerAnimalDay * remaining)`, capped, `factor = 1 - capped` (`wildlife.ts:517-531`).
- Controls reduce `remaining` (`wildlife.ts:412-431`), so a purchased control raises the factor.
- Yield link: `agronomy.ts:1661` inside `fieldPestQuality`.
- Cash: controls debit `crop_protection` and credit `cash` (`wildlife.ts:696-708`); better yield changes harvest revenue.
- Docs: `lat.md/precision-agronomy.md:73`, `:81`.
- Evidence class: source-verified.

## What works

Threshold-driven treatment changes both the damage factor and the cash ledger; the effect reaches yield settlement rather than stopping at an alert.
