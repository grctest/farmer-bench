# Stage 4 — Information output

**Question:** does `scoutingObservation` produce a result the agent can act on rather than a notice?

## What works

- `src/farmbench/engine/scouting.ts#scoutingObservation` produces a precision-bearing result persisted to scouting history; live consumers include a spray gate (`src/farmbench/tools/registry/field-work-resistance.ts:119-132`), a pest alert (`src/farmbench/engine/pests.ts`), and settled spray efficacy (`src/farmbench/engine/crop-operations.ts`). So scouting is not notice-only. **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** the spray gate emits `enablingTool: 'scout_field'` (`field-work-resistance.ts:93,128,142,156,209`), naming the *free* walk tool registered at `src/farmbench/tools/registry/field-work.ts`, not the payable `scout_field_visit` purchase. Both write `field.scoutingHistory`, so a purchase satisfies the gate, but the hint does not name the payable tool — an A/B agent cannot tell which action costs money. **[source-verified]**

## How to fix

- Emit both tools in `enablingTool`/`redirect` (`scout_field_visit` when cash is available, `scout_field` for a free walk) at `src/farmbench/tools/registry/field-work-resistance.ts`.
