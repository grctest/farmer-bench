# Stage 4 — Settlement

**Verdict: Partially functional.** Given a lot already at the elevator, `settle_elevator` is engine-authoritative, single-shot, and reconciles its ticket to posted cash. The helper path cannot be reached through the exported schemas (Stage 3), and reputation is applied twice while the regulator-compliance factor is dropped.

## Evidence context

seed `1` (not re-probed) · rulesetId `realism_v1` · opening scenario `standard` · horizon 365 days / 1,460 ticks.

## Gate matrix

| Gate | Result | Evidence / symbol |
|---|---|---|
| Exposed | Partial — `settle_elevator` exported schema has `lot_id`, `inspect`, `quantity` aliases, `ticketId`, price keys, but no `dest`/`enforceDelivery`; `sell_spot` has no lot id | dated `docs/reference/tools/logistics.json`, `docs/reference/tools/markets.json` |
| Reachable | Partial — requires `storageStructureId === 'elevator'`; `NOT_AT_ELEVATOR` with `enablingTool: haul_load`; lien and graded-lot gates run first | `logistics.ts:1473-1547` |
| Executed | Yes — `sellSpotLot` posts one `crop_sales`/`cash` entry; dockage and queue post additional balanced entries | `logistics.ts:1923-1985`, `markets.ts#sellSpotLot` |
| Effective | Yes — grade/shrink/drying/dockage move cash; caller price/basis/premium ignored | `logistics.ts:2108-2112`, `markets.ts#sellSpotLot:1032-1040` |
| Observable | Yes — full `settlementTicket` with itemized lines, `canonicalGradeHaircutCents`, `mycotoxinRisk`, `inspectionDefect`, `reconciliation` | `logistics.ts:2066-2162` |
| Settled/durable | **Fail** — `applyHaulWorkOrder` overwrites the `elevator` seam and drops prior `settlements` | `crop-haul.ts:684-686` |
| Economical | Not verifiable | no 365-day probe |

## Complete trace

1. **Replay / gate order** — `settle_elevator` (`logistics.ts:1412-2164`) derives `ticketId = elevatorSettlementTicketId({lotId, year, day, workOrderId})` (`elevator.ts:1215-1235`) and rejects an echoed receipt id or derived id at 1449-1465 (`ALREADY_SETTLED`) before any ledger write. Then `assertLotSaleable` (`elevator.ts:446-504`), `lienSaleStatusForLot` (`lender.ts`), `storageStructureId === 'elevator'` (`NOT_AT_ELEVATOR`), `gradedLotSettlementBlock`, `getBuyerStanding`/`buyerStandingBlock`, and ranked price resolution.
2. **Drying / shrink / moisture** — `elevatorDryingFeeCents(quantity, moisturePct, gate, 8)` with a credit for any previously paid `dryingFeePaidCents` (1643-1663); `elevatorScaleShrink` with catalog midpoint shrink rate (1664-1681); `moistureSettlementPreview` disclosed (1915-1922).
3. **Bin mixing / inspection / mycotoxin** — `originStructureId`/`storageStructureId` mate moisture spread → `binGradeAfterMixing` and `BIN_GRADE_LADDER` (1682-1753); `inspectionDefectReveal` (seed-derived, can only downgrade, 1731-1740); `mycotoxinRiskIndex` from lot bin temperature/DON/aeration (1718-1726). `crackedGrainDockageCents` uses `harvestReport.crackedGrainPct` (1714-1717).
4. **Grade and reputation pricing** — `settledLotPriceCents` (`market-sale-paths.ts:476-718`) resolves persisted DON/germination/bruise/moisture truth and computes a state-derived payable price, applying `reputationPriceMultiplier(counterpartyScore)` at line 631 and subtracting `deliveryMissPenaltyCents`. At `logistics.ts:1811-1814` the result passes through `applyReputationTermsToSettlement`, which applies `reputationTermsMultiplier(score)` again — **two reputation multipliers** (High H1). `getBuyerStanding`'s `priceMultiplier`/`termsMultiplier` include `regulatorComplianceFactor` (`buyer-standing.ts:178-207`), but the settle path uses the raw `score`, so compliance is dropped.
5. **Malting / IP / certification** — in-spec barley earns `MALTING_PREMIUM_CENTS_PER_BU`, failed spec falls back to feed (`logistics.ts:1826-1864`); `resolveCertificationSale` adds a bounded premium and fraud withholding (1866-1889). Both ride the paid price into cash.
6. **Ticket and posting** — `buildSettlementTicket` (`elevator.ts:922-1036`) lists gross, certification premium, reputation adjustment, shrink, drying, grade, cracked, bin-mixing, mycotoxin, inspection, queue, handling, freight and checks safe integers and double reputation application. `settlementCashReconciliation` (`elevator.ts:1197-1205`) requires `cashPosted === ticket.netCents` or returns `SETTLEMENT_RECONCILIATION_FAILED` with `varianceCents` (no state change). `recordBuyerSale` persists reputation; `persistElevatorSettlement` stores one receipt per ticket.
7. **No-lot calculator** — `quantityBu`/`priceCentsPerBu` with no lot returns `PREVIEW_ONLY`, posts nothing (`logistics.ts:1416-1432`).
8. **Outlet parity** — `sell_spot` applies the same severe-moisture gate, catalog-midpoint drying, scale shrink, grade cap, mycotoxin, and one `buyerStanding.priceMultiplier` (`markets-tool-sell-spot.ts:477-556, 609-718`). `bushelOnlyLotBlock` (flower-only) is called by both spot and elevator; `settle_specialty_contract` and `sell_product` have their own price/gate authorities. The drying rate differs between `sell_spot` (catalog midpoint) and `settle_elevator` (hardcoded 8), so the two outlets do **not** have gate/price parity for a wet grain lot.

## Source-derived defects

- **H1** — double reputation at `logistics.ts:1788 + 1811-1814`; compliance factor never reaches cash. Fix: pass `standing.priceMultiplier` (already blended once) into one authority, drop one of the two applications.
- **M1** — `crop-haul.ts:684-686` overwrites `state.elevator`, discarding `settlements`; the invariant (`invariants.ts#assertElevatorSettlements`) only validates records that remain, so the loss is silent.
- **M2** — `logistics.ts:1658` hardcodes `8` instead of the catalog midpoint used by ranking and `sell_spot`.
- **M3** — `gradeHaircutCents` is a residual plug (`logistics.ts:1908-1913`); `canonicalGradeHaircutCents` is printed separately and can differ. At low standing the plug absorbs the reputation haircut, so the printed grade line can show a large, non-grade discount.
- **L2** — `IGNORED_SALE_PRICE_ARGS` (`markets.ts:221-236`) omits `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`; `sell_spot` silently drops them without echo.
- **L4** — `settle_elevator` accepts any `dest` string and prices through `destinationRealizedPriceCents` with no matching offer, then calls `recordBuyerSale` on that key; `get_elevator_matrix` rejects the same unknown destination.
- **L5** — `elevatorSettlementTicketId` contains no settled quantity, so a second partial settlement of the same lot on the same day is refused as `ALREADY_SETTLED`.
- **L6** — `bushelOnlyLotBlock` refuses only flower lots; `assertLotSaleable` returns `null` for other non-`bu` units. Public reachability of a non-bushel lot at the elevator is not established (`haul_load` and `store_grain` both refuse non-`bu`), so this is a latent parity gap rather than a demonstrated mint.

## Resolved since prior audit

- V30-01: reputation-priced settlement now reaches cash through `getBuyerStanding`/`settledLotPriceCents` (the state-derived accessor, not a caller score). **Partially resolved** — the accessor is live, but the multiplier is applied twice and the compliance factor is dropped (H1).
- `sellSpotLot` anti-mint clamp and state-derived price flag (`markets.ts:944-951, 1032-1039`) prevent caller prices from moving cash.
- The no-lot `settle_elevator` calculator is explicitly `PREVIEW_ONLY` with no mutation.
- The seeded inspection reveal can only downgrade (`elevator.ts#inspectionDefectReveal`).
