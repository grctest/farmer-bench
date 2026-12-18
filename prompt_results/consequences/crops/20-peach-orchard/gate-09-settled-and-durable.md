# Gate 9 — Settled and durable

**Verdict: Partially functional.** Each posting is balanced and paired with a state
guard; duplicate calls cannot double-post. The disposal loss is never recognised and
no replay `onceKey` is used, so durability rests on state stamps alone.

## Posting ledger (source-verified, exact accounts)

| Event | Memo | Debit | Credit | Once guard |
|---|---|---|---|---|
| Establish | `Perennial establishment: Peach orchard` | `equipment 60,000,000¢` | `cash 60,000,000¢` | no block / funds / field-free checks (`establishBlock:405-438`) |
| Prune | `Dormant pruning: Peach orchard` | `labor 880,000¢` | `cash 880,000¢` | prune-season stamp (`pruneBlock:527-535`) |
| Thin | `Fruit thinning: Peach orchard` | `labor 1,200,000¢` | `cash 1,200,000¢` | `lastThinYearIndex` (`thinFruit:585-587`) |
| Harvest | none | — | — | one lot + field stamp + real-year row (`harvestBlock:977-1003`) |
| Sale | `Perennial fruit sale: peach (FRUIT-F-001-2)` | `cash valueCents` | `crop_sales valueCents` | lot consumed (`sellPerennialFruitLot:1198-1225`) |
| Disposal | `Perennial fruit disposal: peach (FRUIT-F-001-2)` | `losses 2,500¢` | `cash 2,500¢` | lot consumed (`disposePerennialFruitLot:1286-1309`) |
| Removal | `Perennial block removal: peach on F-001` | `cash salvage` | `equipment salvage` | block/structure removed (`removeBlock:1417-1446`) |

All postings go through `postLedgerEntry` (`ledger.ts:150-214`), which enforces balance,
safe-integer totals, a closed-period watermark and an optional `onceKey`. Cash balance is
always recomputed as `accountBalanceCents(ledger, 'cash')` after each posting, so the
finance cash field and the ledger cannot drift.

## Settlement invariants

- Debits equal credits for every line above; no mint on refusal paths (unchanged state
  returned).
- Sale posts once even on retry: first call removes the lot via
  `consumeInventoryQuantity` (full quantity → filter out lot); second call →
  `NO_SUCH_LOT`.
- Disposal posts once by the same consumption rule.
- Removal posts only when `salvageValueCents > 0`; same-year establishment + harvest
  zeroes salvage and posts nothing (`:1384-1390,1417-1436`).
- `computeNav` and `forcedLiquidationNav` both derive from the same `LedgerState` and
  asset list; `scoreFarmRun` keeps opening and terminal bases side by side
  (`scoring.ts:1291-1316`), so snapshots cannot select a different basis.
- Year rollover: `lastPerennialHarvestYearIndex` and `lastPerennialRemovalYearIndex`
  live on the field, not the block, so re-establishment cannot re-harvest or re-establish
  in the same year (`harvestBlock:977-979`, `establishBlock:418-423`).

## Durability defects

1. **P13 (Medium)** — at removal only `salvageValueCents` is credited to `equipment`;
   the difference `navBasisCents − salvageValueCents` (wear and same-year charge) is
   never posted as a disposal loss. The ledger's equipment balance therefore remains
   above the realised asset basis even though NAV correctly releases the structure.
   Exact fix: post `equipment_disposal_loss` debit / `equipment` credit for that
   difference in `removeBlock` before the structure filter.
2. **No `onceKey` (Low, source-verified)** — none of the seven postings passes the
   fifth `postLedgerEntry` argument, so replay safety is entirely state-derived. Any
   future caller that rebuilds state without the guards could double-post; the current
   named duplicates are all guarded.
3. **P8 (Medium)** — a skipped bearing year has no ledger line and no immediate history
   row; the later backfill writes history without any settlement, which is correct
   ("marker is not a charge") but leaves the year unrecorded until a later harvest.

**Technical support:** partially functional. **Economic:** cash, receivables and NAV
reconcile once for every live posting; the unrecognised equipment disposal basis is the
remaining accounting gap.
