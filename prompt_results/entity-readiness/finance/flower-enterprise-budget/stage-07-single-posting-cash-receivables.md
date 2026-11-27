# Stage 7 — Single posting of cash and receivables

**Gate result:** Exposed ✓ (generic guards) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-08).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/finance.md`, `lat.md/invariants.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `postLedgerEntry` posts balanced double entries | `engine/ledger.ts#postLedgerEntry:141` | source-verified | Settled ✓ (generic) |
| `buildSettlementTicket` reconciles a grain load once | `elevator.ts#buildSettlementTicket:842` | source-verified | Settled ✓ (generic) |
| `lienSaleGuard` refuses pledged sale without release | `lender.ts#lienSaleGuard:661-669`; `core/errors.ts:52,98` | source-verified | Effective ✓ (generic) |
| `assertStateInvariants`/`assertWithholdingReconciled` validate state | `state/invariants.ts#assertStateInvariants:102`; `labor.ts#assertWithholdingReconciled:221` | source-verified | Settled ✓ (generic) |
| `DUPLICATE_BATCH` blocks reprocessing the same raw lot | `value-added-processing.ts:519-527` | source-verified | Settled ✓ (generic) |
| No flower lot/receivable reaches any outlet | `harvest.ts:538`; `schemas.ts:43` | source-verified | **Reachable ✗** (FBE-08) |
| No flower-specific double-sale/lien code | `lender.ts:661`; `core/errors.ts:52` | source-verified | Effective ✗ (FBE-10) |

## Full trace

- **Public tool / action + schema.** `sell_spot`, `sell_direct`, `sell_product`, contract tools; sale schemas carry no caller price (`markets-tool-sell-spot.ts:94-150`). No flower lot.
- **Registration / availability predicate.** `registry.ts:714`; sale handlers require a live lot with a resolvable product; no flower lot.
- **Handler.** Generic sale handler applies `settledLotPriceCents:123`, `lienSaleGuard:661`, posts through `postLedgerEntry:141`.
- **Engine mutation.** Generic sale consumes the lot and posts cash/receivable once; no flower sale.
- **Scheduler / Night caller.** `tick.ts:26-43`; `marketing-contracts.ts#settleDueCollections` collects receivables.
- **Persisted state and invariants.** Ledger/withholding/receivable invariants validated at `state/invariants.ts:102`, `labor.ts:221`. No flower entries.
- **Observation / alert.** `buildObservation:2280` for known sales only.
- **Ledger / NAV settlement.** Generic guards verified live; unreachable for flowers.
- **Exact symbols.** `ledger.ts:141`; `elevator.ts:842`; `lender.ts:661`; `core/errors.ts:52,98`; `labor.ts:221`; `state/invariants.ts:102`; `dispatcher.ts:832,1606`.

## Defects

FBE-08 (Medium): single-posting/lien/double-sale guards are live but have no flower caller. FBE-10 (Medium): no flower-specific codes.
