# Stage 4 — Zone blocks — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

Whole-field `standard` and zoned `realism_v1` creation/activation: target-zone validation, per-zone annual-rate state, field-stage fallback, buffer geometry and identical legal-mirror gates at creation and activation.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `spray_field` accepts `zones`; zone tools in `registry-work-order-zones.ts` | Exposed | source-verified |
| Provider schema / fallback / aliases | zone id/acres keys via fallback key sets | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` before handler | Enforced | source-verified |
| Handler | `registry-work-orders.ts:1074-1099` gated on `rulesetId === 'realism_v1'` and `zones` | Real handler | source-verified |
| Engine mutation | `checkZoneSprayBlocks` `:1079`; `checkStandardSprayBlocks` `:1103` | Mutates on BOOK | source-verified |
| Scheduler / Night caller | activation re-checks standard blocks at `registry-work-order-activation.ts:402` | Runs | source-verified |
| Persisted state / invariants | zone coverage and `assertWorkOrders`, `assertCoverageInvariants` | Guarded | source-verified |
| Observation | zone alerts via `buildZoneAlerts` `zone-observability.ts:484` | Observable | source-verified |
| Ledger / NAV / scoring | zone-proportional effects via `zoneFactor` `scheduler/zone-commit.ts` | Settled | source-verified |

## Positive path

In `realism_v1`, a targeted spray enumerates target zone ids, calls `checkZoneSprayBlocks` with `legal` from `sprayLegalContextWithBuffer` (`work-order-planning.ts:303`), and refuses on any blocking reason. The standard whole-field path now applies the same four legal cuts at creation (`:1103`) and activation (`registry-work-order-activation.ts:402`).

## Negative / guard path

`resolveZoneRequest#lookupAcres` (`registry-work-order-zones.ts:71-74`) prefers `field.zones` over `field.managementZones`, so a realism zone id that collides with a whole-field zone id can book whole-field acres. Zoned legal blocks are gated on `realism_v1`; a `standard` run with a `zones` payload does not get per-zone blocks.

## Exact citations

- `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` (`:262`)
- `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks` (`:382`)
- `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` (`:71`)
- `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` (`:303`)
- `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (`:484`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-03 | Medium | `lookupAcres` prefers realism `field.zones`, so a zoned spray can book whole-field acres. |
| L-01 | High | Per-zone legal blocks are `realism_v1`-only; standard runs lack zone parity. |
