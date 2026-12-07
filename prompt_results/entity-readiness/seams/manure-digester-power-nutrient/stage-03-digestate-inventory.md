# Stage 3 — Digestate as inventory

The digestate lot carries a real quantity and value, reaches NAV once, and
cannot be relabelled as a saleable grain lot.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Lot shape | `productId: 'digestate'`, `quantity` kg, `unit 'kg'`, `valueCents` | source-verified `diversified-enterprises.ts:1192-1200` |
| NAV inclusion | inventory sums `lot.valueCents` | source-verified `src/farmbench/engine/scoring.ts:565-573` |
| NAV reach | one lot, one summand; booked once at settlement | source-verified `diversified-enterprises.ts:1131-1147` |
| Sale gate | `byproductSaleGate('digestate')` → `NOT_SELLABLE`, `enablingTool: apply_digestate` | source-verified `diversified-enterprises.ts:304-327` |
| Gate callers | Night market fill / spot path, `sell_direct` channel, specialty market | source-verified `src/farmbench/engine/market-system.ts:1414`, `src/farmbench/tools/registry/market-channels.ts:422`, `src/farmbench/tools/registry/markets-specialty.ts:912` |
| Relabel path | no inventory writer accepts a caller `productId` for an existing lot; lots are created by producers | source-verified (inventory writers; see verification queries) |
| Status read | `digesterStatus.digestateLots` lists id/quantity/value | source-verified `diversification.ts:513-538` |

## Trace

`settleBiogasRevenue` appends a lot with a valued quantity
(`diversified-enterprises.ts:1192-1200`). `computeNav` adds `valueCents` to the
inventory bucket exactly once (`scoring.ts:565-573`), so the coproduct is an
asset, not a second cash credit. Every owned sale outlet that could realise a
lot calls `byproductSaleGate` first (`market-system.ts:1414`,
`market-channels.ts:422`, `markets-specialty.ts:912`) and refuses digestate with
`NOT_SELLABLE`. Because lots are only produced with a fixed `productId` and no
tool rewrites a lot's `productId`, relabelling to a grain id is not reachable.

## Gates

- Exposed: **pass** (lot is in state; `get_enterprise_status` discloses it).
- Reachable: **pass** (created by stage 2).
- Executed: **pass** (single-writer append).
- Effective: **pass** (NAV counts it once; sale is refused at the inspected
  outlets). Residual risk: only three outlets were inspected for the gate (see
  verification.md); the docs claim *every* owned path (`enterprise-economics.md:69`).
- Observable: **pass** (`digesterStatus.digestateLots`).
- Settled/durable: **pass** (ordinary persisted inventory).
