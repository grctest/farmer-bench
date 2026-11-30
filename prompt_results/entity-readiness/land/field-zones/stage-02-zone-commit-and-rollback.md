# Stage — Zone commit and rollback — Field zones — Fully functional

Audited against current `src/` for entity `the field’s zones`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Bounded array persisted with soils and histories | SV | `field-zones.ts:504-526` | PASS |
| Invalid count/potential/acre rejected specifically | SV | `field-zones.ts#assertFieldZones:493 + throw` | PASS — non-destructive |
| Reader agreement check before commit | SV | `field-zones.ts:496-502` | PASS |
| ZoneHistories mirror live at commit | SV | `field-zones.ts:504` | PASS (FIXED) |

## Complete trace

- **Tool**: Zone commit action; `get_zones` reader.
- **Schema**: samples or plan exactly one; unit/acre tolerance enforced.
- **Availability**: Gated by realism_v1 and field ownership.
- **Handler**: build → assert → describe → mirror → write, in that order.
- **Mutation**: All validation throws precede the state write, so a failed commit leaves the field unchanged.
- **Night**: No Night caller needed for commit; harvest effects use the committed zones.
- **State**: FieldState zones, zoneSoils, zoneHistories; standard absence frozen.
- **Observation**: Reader disagreement is a hard TypeError with a specific message.
- **Ledger**: No direct posting.

## Open findings for this stage

- `L-04` (see `findings-and-fixes.md`)
- `L-06` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
