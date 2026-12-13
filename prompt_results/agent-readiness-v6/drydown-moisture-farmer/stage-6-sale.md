# Stage 6 - Sale

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Outlet | Phase | Registration | Moisture gate | Caller price |
|---|---|---|---|---|
| `settle_elevator` | `M/A/E` | `src/farmbench/tools/registry/logistics.ts:1414` | severe-moisture reject via `assertLotSaleable` (`:1493-1501`), drying fee + scale shrink (`:1650-1695`) | read but ignored for the lot path (`:1595-1608`) |
| `sell_spot` | `E` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:128` | `elevatorMoistureDisposition` reject -> `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` (`,:500-535`), drying fee and shrink (`:540-600`) | `CALLER_PRICING_IGNORED` (`:280-295`) |
| `sell_direct` | `M/A/E` | `src/farmbench/tools/registry/market-channels.ts:465` | `assertLotSaleable` (`market-channels.ts:835`) | caller prices ignored by description and price owner |
| `settle_specialty_contract` | per entry | `src/farmbench/tools/registry/markets-specialty.ts:811` | contract terms | contract terms |

## Parity checks

- **Severe moisture:** both elevator outlets call `elevatorMoistureDisposition`
  with the catalog gate and return `ELEVATOR_REJECTED` plus an enabling
  `manage_storage`/`dry_batch` action
  (`markets-tool-sell-spot.ts:510-535`, `logistics.ts:1650-1665`).
- **Drying/shrink:** both use `elevatorDryingFeeCents` and
  `elevatorScaleShrink`; the elevator path also credits drying already paid
  (`logistics.ts:1643-1695`).
- **Grade/mycotoxin:** `settledLotPriceCents` and the grade cap are shared
  (`market-sale-paths.ts`, used at `logistics.ts:1770-1790` and
  `markets-tool-sell-spot.ts:640-680`).
- **Lien:** all consumed-lot outlets use the shared `lienSaleStatusForLot` /
  `lienSaleGuard` decision (`src/farmbench/engine/lender.ts:851-930`).
- **Delivery:** elevator requires the lot at the elevator (`NOT_AT_ELEVATOR`,
  `logistics.ts:1519-1562`); spot enforces delivery only when configured and
  offers `scheduleHaul` (`markets-tool-sell-spot.ts:340-400`).
- **Ticket reconciliation:** the elevator path reconciles its ticket to posted
  cash and fails closed (`SETTLEMENT_RECONCILIATION_FAILED`,
  `logistics.ts:2010-2028`).

## `ELEVATOR_REJECTED` recovery

The rejection data carries `enablingTool: 'manage_storage'`,
`action: 'dry_batch'`, `targetMoisturePct` (`markets-tool-sell-spot.ts:520-534`;
`logistics.ts` reject path mirrors the saleable gate data). The dryer path
(`stage 3`) is reachable in `M/A/E`, so the recovery path exists; the only
friction is the partial-capacity rejection noted as D31-R1.

## Stage verdict

**Fully functional (source-verified).** Every applicable outlet enforces the
same lot truth and no outlet trusts a caller price for a real lot.
