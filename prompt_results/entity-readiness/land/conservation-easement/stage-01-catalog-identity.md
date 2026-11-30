# Stage 01 — Catalog identity

**Stage verdict:** Fully functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `LAND_ENTERPRISES.conservation_easement` loads from state authority | `land-enterprises.ts:33-41` | source-verified |
| Annual rate 6,500¢/acre, `restrictsCropping: true`, duty day 120 | `:36,37,40` | source-verified |
| Published bands / valid kinds readable | `publishedLandEnterpriseBands:53-71`; `landEnterpriseStatusView:598-625` | source-verified |
| Tool surface exposes status/bands | `tools/registry/land-enterprises.ts` | source-verified |

**Trace:** catalog constant → `publishedLandEnterpriseBands` → `get_land_enterprise_status` → observation. The row is a state authority, not a caller label; unknown kinds reject with `UNKNOWN_PRODUCT`.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.
