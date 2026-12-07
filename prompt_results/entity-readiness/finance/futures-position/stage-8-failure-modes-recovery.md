# Stage 8 - Failure modes and recovery

## Evidence matrix

| Failure | Rejection | Source | Non-destructive? |
|---|---|---|---|
| Insufficient cash to open | `INSUFFICIENT_FUNDS` | `tools/registry/markets.ts:1116-1122` | yes, original state |
| Insufficient cash to cure | `INVALID_DEPOSIT` | `market-system.ts:1148-1154` | yes |
| Unknown position | `UNKNOWN_POSITION` | `markets.ts:1207-1213`, `market-system.ts:1147` | yes |
| Invalid crop | ornamental block code | `markets.ts:1060-1063` | yes |
| Invalid quantity/side/day | `INVALID_HEDGE` / `VALIDATION_ERROR` | `markets.ts:1103-1134` | yes |
| No quote | `INVALID_HEDGE` | `markets.ts:1091-1097` | yes |
| Missed margin notice | forced liquidation after cure window | `market-system.ts:1278-1312` | terminal, but notice precedes it |
| Caller-forged price | ignored (not reported) | `markets.ts:1056-1104` reads no price arg | yes |
| Duplicate settlement | position removed after close/expiry/liquidation | `markets.ts:1247-1252`; `market-system.ts:1294-1299`, `:1840-1848` | yes |
| Blocked sale | not applicable | - | - |

## Trace

Every rejection returns the input `state` unchanged with a code. Recovery paths exist: `deposit_futures_margin` cures a call when the resulting equity reaches the standing-aware floor (`market-system.ts:1172-1198`), and `close_position` realizes P&L and releases margin. Liquidation is the last resort after an announced 3-day window. No path was found that mints cash: settlement entries are balanced and the unpaid loss becomes a payable.

## Stage verdict

**Fully functional** for rejection and recovery. Minor: ignored caller price args are not disclosed (Low).
