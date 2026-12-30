# Stage 7 — Single posting of cash and receivables

## Scope

Verify `postLedgerEntry` posts each sale once, the settlement receipt reconciles
receivables, `assertWithholdingReconciled`/`assertStateInvariants` prevent a
graded lot selling twice or a rejected lot becoming cash, and liens
(`lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`) are honoured at every flower
outlet.

## Verdict

**Partially functional** (`source-verified`). Cash posts once and the once-key
prevents double sale of the same crop/day, but `settleFloristDemand` skips the
lien and shared settlement gates (**FBE-09**, High). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| One posting per sale | `flower-enterprise.ts#settleFloristDemand` calls `postLedgerEntry` only when `revenueCents > 0`, with `cash` debit / `crop_sales` credit; `sell_direct` uses `sellSpotLot` → one post | source-verified |
| Once-key settlement | `onceKey = `${yearIndex}:${crop}:${day}``; a second `settleFloristDemand` on the same day returns `ALREADY_SETTLED` without mutation | source-verified |
| Rejected lot cannot become cash | `settleFloristDemand` filters `cull`/failed-holding lots and returns `QUALITY_REFUSED`; `sell_direct` rejects cull-grade lots from non-cull channels (`UNACCEPTED_GRADE`) and uses `disposeFlowerLot` (cull registry) | source-verified |
| Settled gross reconciles | `settledLotPriceCents` is the shared price authority; ledger amount equals sum of `priceCentsPerUnit × take` and `finance.cashCents` is re-derived via `accountBalanceCents(ledger, 'cash')` | source-verified |
| Receivables path | flower sales are immediate cash; no flower receivable/deferred path exists (grain `buildSettlementTicket`/receivables remain grain-only). `buildSettlementTicket` is sound for grain and not reachable for bunches | source-verified |
| Withholding invariant | `labor.ts#assertWithholdingReconciled` prevents a withheld wage from persisting without an unreviewed failed task; called by the labor/state validation path | source-verified |
| State invariants | `assertStateInvariants` checks ledger balance, unique `flowerDemand` settlement keys, unique `flowerCutLabour` keys, and non-negative counts | source-verified |
| Lien at `sell_direct` | `sell_direct` resolves the lot then calls `lienSaleStatusForLot`/`lienSaleGuard`; blocked lots return `SALE_REQUIRES_LIEN_RELEASE` with `pledgedLotRefusal` before mutation | source-verified |
| Lien at `settle_florist_demand` | **No.** `settleFloristDemand` filters lots by product/unit/grade/cooler only; it never calls `lienSaleGuard`/`lienSaleStatusForLot` and directly posts cash | source-verified (defect) |
| Other settlement guards at `settle_florist_demand` | **No.** no `lotSettlementGuard`/`gradedLotSettlementBlock`/withdrawal check (only grade/cooler). `sell_direct` carries these | source-verified (defect) |

## Complete trace

- **Public tools / actions:** `settle_florist_demand`, `sell_direct`,
  `sell_product` (finished flower goods), `dispose_flower_lot`/disposal path,
  `pay_payroll`.
- **Schema / registration / availability:** `settle_florist_demand` schema
  closes over `cropId`/`quantity`; no caller price or grade is honoured (echoed
  in `ignoredArgs`). No availability predicate.
- **Handler:** `settleFloristDemand` (selection, price, post, settlement row);
  `sell_direct` (lien/cooling/grade/capacity guards, `sellSpotLot`);
  `disposeFlowerLot` (paid disposal).
- **Engine mutation:** `ledger`, `finance.cashCents`, `inventory`,
  `extendedSystems.flowerDemand.settlements`; `flowerCutLabour` postings for
  labour; worker withheld pay.
- **Scheduler / Night:** `advanceFlowerEnterpriseNight` reads settlement records
  for notices; payroll accrual/settlement runs at Night in `labor-system.ts`.
- **Persisted state / invariants:** ledger postings/uniqueness, flower demand
  keys, flower cut labour keys (all in `assertStateInvariants` delegates); worker
  withholding.
- **Observation / alert:** `FLOWER_SETTLEMENT` notices keyed by settlement key;
  `FLOWER_EXPIRED` deadline alerts; refusal codes with enabling tools.
- **Ledger / NAV:** single cash/crop_sales posting; inventory reduction; NAV
  moves by cash + remaining lot value; no double counting of a sold lot.
- **Exact source symbols:** `engine/ledger.ts#postLedgerEntry`;
  `engine/flower-enterprise.ts#settleFloristDemand`, `#disposeFlowerLot`;
  `engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`;
  `engine/labor.ts#assertWithholdingReconciled`;
  `engine/state/invariants.ts#assertStateInvariants`;
  `engine/elevator.ts#buildSettlementTicket` (grain only);
  `commands` codes in `core/errors.ts#ERROR_CODES` (`SALE_REQUIRES_LIEN_RELEASE`).

## Finding

- **FBE-09 (High):** `settleFloristDemand` bypasses the lien guard and the
  shared lot-settlement gate. A pledged flower lot can be sold to cash with no
  lien release; add `lienSaleStatusForLot` / `lotSettlementGuard` checks before
  any inventory or ledger mutation and return `SALE_REQUIRES_LIEN_RELEASE` with an
  enabling tool.
- **FBE-16 (Low):** `SALE_REQUIRES_LIEN_RELEASE` is a member of `ERROR_CODES` and
  `ERROR_MESSAGES`, not a separately exported symbol at the cited path. This is a
  naming/anchor drift, not a runtime blocker; export a named constant or correct
  the citation.
