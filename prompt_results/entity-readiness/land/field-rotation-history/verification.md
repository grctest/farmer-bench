# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe, `bun test`, or full check chain was run (per the no-probe rule and instruction). All claims below are **source-verified**; schema rows come from a read-only static import of `exportToolSchemas()` and `TOOL_REGISTRY`, not from a dispatched call.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/state/land-state.ts#LandParcelState` | yes | yes | yes | 11 |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | yes | 157 |
| `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents` | yes | yes | yes | 8 |
| `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` | yes | yes | yes | 13 |
| `src/farmbench/engine/soil.ts#createSoil` | yes | yes | yes | 14 |
| `src/farmbench/engine/field-history.ts#withFieldHistory` | yes | yes | yes | 9 |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | yes | 9 |
| `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater` | yes | yes | yes | 4 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/field-history.ts#zonedRotationPenaltyFactor` | yes | yes | yes | 5 |

## Registered tools checked (static, exactly one registry entry each)

| Tool | Domain | Phase | Exported properties (count) | Availability predicate |
|---|---|---|---|---|
| `get_field_status` | observe | `*` | 15 | none (`isAgentAdmitted`) |
| `plant_field` | field_work | `*` | 489 | none |
| `install_tile` | field_work | `M/A/E` | 37 | none |
| `get_drainage_status` | operations | `*` | 9 | none |
| `repair_tile` | operations | `M/A/E` | 11 | none |
| `get_lease_status` | leases | `*` | 11 | none |
| `give_lease_notice` | leases | `M/A/E` | 397 | none |
| `request_rent_renegotiation` | leases | `M/A/E` | 404 | none |
| `decide_rent_renegotiation` | leases | `M/A/E` | 3 (`action`, `verb`, `dry_run`) | none |
| `get_land_auctions` | leases | `*` | 9 | none |
| `bid_on_land_auction` | leases | `M/A/E` | 403 | none |
| `get_management_zones` | management_zones | `*` | 9 | none |
| `define_management_zones` | management_zones | `*` | 4 | none |
| `get_field_microclimate` | observe | `*` | 7 | none |
| `apply_lime` | field_work | `M/A/E` | 400+ | none |

No duplicate registrations, no placeholder/shadow registration and no `agentSafe: false` gate were found for these tools. All are provider-visible through `providerVisibleTools()`.

## Schema parity checks that failed

- `plant_field` does not admit `rotationPolicy` (exported schema and `validationInputSchema` both closed with `additionalProperties: false`); `strictPolicyFromInput(input, 'rotationPolicy')` at `registry-work-order-planting.ts:1564` cannot be reached through the dispatcher.
- `decide_rent_renegotiation` exports only `action`, `verb`, `dry_run`; the handler requires `requestId` and `decision` (`land-auctions.ts:930-960`), and the domain validation key set contains `requestId`/`managerId` but not `decision`/`answer`.
- `get_field_status` export omits `include_zones` although the description advertises it; the handler reads `input['include_zones']` (default true).

## lat.md references checked

All fourteen focused documents listed by the prompt exist and were read: `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`. No `lat.md` edit was made.

## Runtime / horizon evidence

- No fixed-seed 365-day or second-season dispatcher run was executed; runtime behaviour is **not re-probed**.
- Source-derived arithmetic (not a runtime claim) is recorded in stage 6 and stage 12.

## Summary

- Anchors checked: 13; missing: 0; unexported: 0; zero-caller anchors present: 3 (`withFieldAndZoneHistory`, `withFieldAndZoneHistoryOncePerCropYear`, `withZonedHistory`).
- Named schema gaps: 3 (`rotationPolicy`, `decide_rent_renegotiation` arguments, `include_zones`).
