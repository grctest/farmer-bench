# Stage 7 — Single posting of cash and receivables

**Stage verdict:** Partially functional. `postLedgerEntry` balances and is idempotent, and the direct/spot outlets honour liens; the florist settlement outlet skips the lien guard (FBE-06), and the budget's revenue reader can miss an advised spot sale (FBE-11).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `settle_florist_demand` (FBE-05 schema gap), `sell_direct`, `sell_spot`, `sell_product`, contract settlement tools.
- **Registration/availability:** all sale tools are phase/domain gated; sale requires inventory, grade/unit gates, certifications and liens where implemented.
- **Handler:** `settleFloristDemand` posts one `cash`/`crop_sales` entry per settlement key (`Florist sale ${year}/${day}: ${cropId}`), guarded by `onceKey`-style `settlements.some(key === onceKey)` check. Direct sales call `markets.ts#sellSpotLot`, which posts `crop_sales` credit once with `postLedgerEntry`. `buildSettlementTicket` (`elevator.ts:922`) is used by community/logistics grain paths, not by the flower path.
- **Engine mutation:** inventory consumed, `finance.cashCents = accountBalanceCents(ledger,'cash')`; settlement key appended; `assertWithholdingReconciled` governs wage escrow, not sales.
- **Scheduler/Night:** contract settlement and settlement notices run at Night; no second posting of the same key.
- **Persisted state/invariants:** `assertStateInvariants` → `assertExtendedSubSeams` rejects duplicate `flowerDemand` settlement keys; `postLedgerEntry` rejects unbalanced entries and closed ledgers, and short-circuits duplicate `onceKey`s.
- **Observation/alert:** `flowerEnterpriseBudget.revenuePostingIds` lists the single posting per sale; refusal codes (`ALREADY_SETTLED`, `QUALITY_REFUSED`, `CAPACITY_EXCEEDED`, `UNKNOWN_ID`, `VALIDATION_ERROR`, `NO_INVENTORY`) are specific.
- **Ledger/NAV settlement:** cash debits/crop_sales credits reconcile; `assertStateInvariants` survives the tick. Lien: `market-channels.ts`/`markets.ts`/`markets-specialty.ts`/`logistics.ts` call `lienSaleStatusForLot`/`lienSaleGuard` and refuse `SALE_REQUIRES_LIEN_RELEASE`; `settleFloristDemand` does not (FBE-06).
- **Exact source symbols:** `ledger.ts#postLedgerEntry:150-191`, `flower-enterprise.ts#settleFloristDemand:496-670`, `markets.ts#sellSpotLot:1036-1093`, `lender.ts#lienSaleGuard/#lienSaleStatusForLot`, `core/errors.ts#SALE_REQUIRES_LIEN_RELEASE`, `labor.ts#assertWithholdingReconciled`, `state/invariants.ts#assertStateInvariants`, `state/invariants-extra.ts:3215-3247`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| One balanced posting per sale | `postLedgerEntry`, `settleFloristDemand:614-633` | source-verified |
| Duplicate settlement key refused | `settleFloristDemand:496-500`, invariants-extra:3226 | source-verified |
| No double posting on replay | `postLedgerEntry.onceKey` + settlement key check | source-verified |
| Rejected lot cannot become cash | `QUALITY_REFUSED`/`CAPACITY_EXCEEDED` early returns, no ledger call | source-verified |
| Liens honoured on direct/spot/specialty/logistics outlets | `lienSaleStatusForLot`/`lienSaleGuard` call sites | source-verified |
| Florist outlet skips lien guard | no lien call in `settleFloristDemand` | source-verified (FBE-06) |
| Advised spot memo may be missed by revenue reader | `markets-tool-sell-spot.ts:194-201` | source-verified (FBE-11) |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (single posting) · Observable ✓ · Settled ⚠ (FBE-06/FBE-11) · Repeatable ✓.
