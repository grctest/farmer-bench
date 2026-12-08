# Stage 5 - Replant or write-off

Question: do drowned stands trigger a real replant or abandonment settlement?

## Design intent

`lat.md/crops.md` "Planting timing and weather losses": replant triggers are keyed to a minimum surviving population, and the `replant_squeeze` playbook offers replant advice and a replant action. `lat.md/water-operations.md`-adjacent code adds `applyReplantFieldCompletion`.

## What works

- The `replant_squeeze` playbook (`src/farmbench/engine/emergency-response.ts:133`) publishes `get_replant_advice`, `order_seed` and `replant_field` actions with costs and a three-day deadline.
- Stand failure is a real stage: `cropStand.stage === 'failed'`, and harvest gates include `ZONE_FAILED`.
- Replant advice uses the remaining-season GDD path (`remainingSeasonGddForDay`) so a second pass can be economically justified.

## What is broken or missing for an AI agent

- `applyReplantFieldCompletion` (`src/farmbench/engine/water-operations.ts:752`) and its wrapper `replantFieldWorkOrderAlias` (`water-operations.ts:769`) have no production caller and no registered tool. The only reference chain is internal: the alias calls the completion, and nothing calls the alias. Drowned-stand replant therefore never reaches this field-level settlement path; only the playbook's generic asset effect runs.
- The completion function keys off the first failed stand in field order (`state.fields.find(...)`), not the requested field's own state, so even a future caller could act on the wrong field. [Enhancement pass: CORRECTED - it returns the state unchanged when the first failed stand is not the requested field (`water-operations.ts:757-760`, `:774-779`), so it refuses rather than acting on the wrong field; the defect is that only the first failed field is addressable. `plant_field` with `replant: true` remains a live replant path (`registry-work-order-planting.ts:757-796`).]

## How to fix

- Register `replantFieldWorkOrderAlias` as a work-order/tool path, or route the `replant_field` playbook action through `applyReplantFieldCompletion`.
- Fix `applyReplantFieldCompletion` to look up the requested `fieldId` directly instead of the first failed stand.
- Add a test that a drowned field replants and settles through the public surface.
