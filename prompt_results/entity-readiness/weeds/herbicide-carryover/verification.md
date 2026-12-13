# Verification - herbicide carryover

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/invariants.md`, `lat.md/tool-domains.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/soil.ts`, `agronomy.ts`, `application-constraints.ts`, `crop-operations.ts`, `crop-completion.ts`, `yield.ts`, `observe-alerts.ts`, `observe-views.ts`, `state/field-state.ts`, `state/invariants.ts`, `tools/registry/field-work.ts`, `tools/registry/observability.ts`, `tools/registry-work-orders.ts`, `tools/registry/scheduler.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims

- The prompt's stage-3 hypothesis (no planting gate) does not reproduce. `plant_field` gates on carryover at `field-work.ts` 320-360 via `carryoverPlantBackDays`/`carryoverPlantBackMet`; re-derived from source, not taken from the notes.
- WD-03: `projectWeedSeedbank` remains an advisory status/alert reader, not settlement.

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Starting point only |

## Environment notes

- The target folder is the batch target `weeds/herbicide-carryover/`.
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `HC-01`: check the no-spray-order elapsed path in `plant_field`.
2. `HC-02`: compare `scout_field` and `get_field_status` carryover disclosure.
3. `HC-03`: check both penalty sites.
