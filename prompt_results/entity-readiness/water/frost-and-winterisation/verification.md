# Verification and limits — frost protection, winterisation and burst pipe

## Checked

- `src/farmbench/engine/water-rights.ts` (hazard helpers, frost table and gate, protection, winterisation, burst, pipe gate, repair); `src/farmbench/engine/water-operations.ts` (frost arms, `frostHarvestGateForField`, night resolution); `src/farmbench/engine/observe-alerts.ts` (winterisation alert, rejection sentences and enabling tools); `src/farmbench/tools/registry/water.ts`; `src/farmbench/tools/registry/water-operations.ts`; `src/farmbench/tools/registry-work-order-planting.ts`; shared `lat.md/` documents.
- Greps: `frostHarvestGateForField`, `winterisationStatus(`, `MAX_FROST_ARMS_PER_NIGHT`, burst alert strings.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes FW-01/FW-05/FW-06, WF-08, RESOLVED-2/4 (cross-checked) |

## Confidence

High on FW-01, FW-05 and FW-06 (direct call-site reads); high on the priced hazard math; low on economics.
