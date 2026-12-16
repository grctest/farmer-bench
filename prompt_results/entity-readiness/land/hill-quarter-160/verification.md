# Verification and limits — `hill_quarter_160`

## Checked

- `parcels.json`; `state/land-state.ts`; `parcel-transfers.ts`; `lease-engine.ts`; `soil.ts`; `field-history.ts`; `field-zones.ts`; `tile-drainage.ts`; `tools/registry/leases.ts`; `tools/registry/land-auctions.ts`; `state/invariants.ts#assertLand`; shared `lat.md/` documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats L-01..L-07 (cross-checked) |

## Confidence

High on the shared structural findings; low on economics.
