# Verification and limits — `irrigated_120`

## Checked

- `parcels.json`; `water-rights.ts`; `water-operations.ts`; `tile-drainage.ts`; `soil.ts`; `lease-engine.ts`; `tools/registry/leases.ts`; `tools/registry/land-auctions.ts`; `tools/registry/water.ts`; `state/invariants.ts#assertLand`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats IR-01, L-01..L-07 (cross-checked) |

## Confidence

High on LAND-A's pivot impact (direct reads); medium on LAND-C; low on economics.
