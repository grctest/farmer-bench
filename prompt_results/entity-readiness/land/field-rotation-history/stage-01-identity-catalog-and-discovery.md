# Stage 01 — Identity, catalog and discovery

**Stage verdict:** Functionally exposed and discoverable (**source-verified**); not runtime-probed.

| Claim | Source | Evidence |
| --- | --- | --- |
| Field state carries `fieldHistory`, `zoneHistories`, `zones`, acres, soil class, tenure | `engine/state/land-state.ts#LandParcelState`, `engine/state/field-state.ts#FieldState` | source-verified |
| History keyed by field and zone id, not caller label | `field-history.ts#zoneHistoryKey:183-188`, `#historyForFieldZone:206-212` | source-verified |
| `get_field_status` exposes bounded history | `tools/registry/observability.ts:975` (`.slice(-4)`) | source-verified |
| Parcel buys/sells settle state-derived economics | `parcel-transfers.ts#parcelClosingCostsCents`/`#parcelSaleNetCashCents`; `tools/registry/leases.ts` | source-verified |

**Trace:** `TOOL_REGISTRY` → `get_field_status` schema → `observability.ts` handler → `FieldState` read → observation payload → `assertStateInvariants`. No caller-forged history label is admitted. Historical "omits soil class/features" claim is resolved (`observability.ts:535-549`).

**Findings:** none at this stage. Per-zone identity is carried but the live store refresh gap is recorded in [F-04](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.
