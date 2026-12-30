# Stage 7 — Failure modes and recovery

## Scope

Enumerate a missing counterparty key, an out-of-range standing, a blocked sale on low
standing, a missed lease notice and a caller-forged band. Verify each rejection is
specific, non-destructive and recoverable.

## Evidence matrix

| Failure mode | Path | Result | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Missing counterparty key | `getCounterpartyReputation` (`reputation.ts:133`), `getInputSupplierReputationScore` (`reputation.ts:372`) | falls back to `defaultCounterpartyReputation()` (50) / legacy key | yes (read only) | yes (neutral score is valid) | `source-verified` |
| Out-of-range standing | `adjustReputation` (`reputation.ts:196`) `clampScore`; `assertReputation` (`invariants-community.ts:200`) | clamped 0..100 on write; invariant throws on corrupt persisted state | write clamps; corrupt state fails closed | yes (original state untouched on clamp) | `source-verified` |
| Unknown supplier id | `order_input` (`inputs.ts:181-186`) | `UNKNOWN_ID` `{supplierId}` | yes | yes (re-issue with a catalog supplier id) | `source-verified` |
| Product not offered by supplier | `placeInputOrder` (`input-market.ts:623-631`) | `VALIDATION_ERROR` with `reason: 'supplier does not offer this product category'` | yes | yes (use a supplier that offers the category) | `source-verified` |
| Low standing / no fill | `placeInputOrder` (`input-market.ts:695-701`) `STOCK_OUT` | `{code:'STOCK_OUT', reason:'supplier reports no available stock'}` | yes | partially — does not name standing or an enabling tool | `source-verified` |
| Insufficient funds / COD | `placeInputOrder` / `order_input` (`inputs.ts:421`) | `INSUFFICIENT_FUNDS`, or `COD_REQUIRED` with `codRequired: true` | yes | yes | `source-verified` |
| Seeded strike | `input-market.ts:706-726` | `STOCK_OUT` with `strike: true` | yes | yes (retry next day/seed) | `source-verified` |
| Cancelled twice | `cancelInputOrder` (`input-market.ts:403-410`) | `UNKNOWN_ORDER` | yes | yes | `source-verified` |
| Missed lease notice | not a supplier seam | N/A for `input_supplier` | — | — | `source-verified` |
| Caller-forged band / score | no tool arg accepted; quote/order compute from state | ignored / not read | yes | n/a | `source-verified` |

Note on "blocked sale on low standing": `inputAvailability` is
`max(0, round(min(stock, requested) × (0.8 + 0.2 × score/100)))`, so a low score reduces
availability proportionally (0.8× at score 0) rather than hard-blocking; with small
quantities rounding lets the order through. The only hard block is when the rounded fill
hits 0. That is a design weakness (and the reason for INS-04).

## Findings

- **INS-04 (Low)** — the `STOCK_OUT` payload for a standing-driven shortfall is generic
  ("supplier reports no available stock") and names neither the standing driver nor an
  enabling tool. `source-verified`.

## Verdict

**Partially functional.** Rejections are specific, non-destructive and mostly
recoverable; the low-standing path is under-explained (INS-04) and the farmable standing
paths (NEW-01, SSH-02) make the standing gate bypassable in the first place.
