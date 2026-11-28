# Stage 01 — Identity and acquisition

**Gate bottom line:** PASS with an acres-pricing partial

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_water_status` (`tools/registry/water.ts:103`) and `buy_water_right` (`:208`) are the single water registrations; `buy_water_right` aliases are declared in `tools/registry.ts#TOOL_REGISTRY`.
- **Reachable** — `waterSourceById` (`catalog/water.ts:41`) resolves only the two catalog rows in `catalog/data/water/water.json` (`domestic_well`, `river_surface_right`); missing field or source returns typed `UNKNOWN_FIELD` / `UNKNOWN_SOURCE`.
- **Executed** — `acquireWaterRight` (`engine/water-rights.ts:209`) writes `WR-<fieldId>` via `permitId` and `WELL-<fieldId>` via `wellId`, with `expiresYearIndex = yearIndex + Math.max(1, years)` (`:236`) and entitlement acres taken from `field.acres` (`:232`).
- **Effective** — `get_water_status` publishes rights, `remainingLitres`, `capacityLpm`, tariff and window advice from persisted state (`water.ts:164-194`).
- **Observable** — Per-source `availabilityFactor`, `reliableFlowLpm`, drought-adjusted capacity and a `recommended` flag are returned with each status read (`water.ts:144-163`).
- **Settled** — The purchase posts one `land`/`cash` ledger pair and debits cash once (`water.ts:344-361`); a same-id re-buy replaces rather than duplicates the right and well (`water-rights.ts:249-256`).
- **Repeatable** — Helper callers were confirmed by grep; no dispatcher season was run. The paid-acres/entitlement mismatch is WF-01.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Right id and expiry are dated state | `water-rights.ts#acquireWaterRight:229-256` | source-verified | PASS |
| Catalog carries only two water sources | `catalog/data/water/water.json` | source-verified | PASS |
| Status reads persisted state | `water.ts#get_water_status:164-194` | source-verified | PASS |
| Paid acres can understate a full-field right | `water.ts:229,251-255 vs water-rights.ts:232` | source-verified | FAIL — WF-01 |

## Findings raised in this stage

- **WF-01 (High)** — caller-paid acres can price a full-field entitlement at a discount. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
