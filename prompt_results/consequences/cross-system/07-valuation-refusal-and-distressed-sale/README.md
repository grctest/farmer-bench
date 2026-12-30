# Consequence audit — valuation, refusal and distressed sale

Static audit of buyer-side valuation, refusal, downgrade and distressed settlement for
`prompts/consequences/cross-system/07-valuation-refusal-and-distressed-sale.md`.
Re-derived from the current tree on 2026-12-28. No tests, lint, typecheck, `lat check`,
full checks or live providers were run. No fixed-seed public-dispatcher probe was
authorized or executed.

## Run identity

| Field | Value used in this report |
|---|---|
| Seed | `1` (repeat seeds `2` and `3` for repeatability claims) |
| Ruleset | `standard` per prompt default; current tree's `RulesetId` is `'realism_v1'` only (`src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`), while `results.ts` accepts both — recorded as a vocabulary mismatch, not a tested run |
| Opening scenario | `baseline` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for carryover, standing and year-boundary claims |
| Runtime probe | not performed (not authorized) |

## Evidence classes

- **source-verified** — read in the current tree (`src/`, `lat.md/`, `README.md`, `CHANGELOG.md`).
  Used for every material finding below.
- **committed-artifact** — current committed catalog JSON / manifests read as data (e.g.
  `grain-handling` profile for corn).
- **runtime-probed** — none. Not claimed anywhere in this report.
- **historical** — the previous anchor-only report in this folder, retained only as a lead.

## Overall verdict

**Partially functional** (source-verified; economic outcome not re-probed).

- **Technical support: Partially functional.** Most outlet gates are genuinely wired to
  persisted state through real callers (`settledLotPriceCents`, `lotConsumptionBlock`,
  `sharedOutletLotBlock`, `livestockSaleGate`, `lienSaleGuard`, `buyerStandingBlock`).
  However, four source-verified defects break the refusal/valuation contract:
  1. Several emitted refusal codes are absent from `tool-codes.ts`, so the dispatcher
     rewrites them as `HARNESS_ERROR` (`NO_CONTRACT`, `UNSELLABLE_CROP`,
     `CROP_QUALITY_REFUSED`, `RESIDUE_HOLD_ACTIVE`, `LOT_QUARANTINED`,
     `FEED_SAFETY_HOLD`, `CONTROL_ZONE_BLOCK`, `LOT_NOT_REFUSED`,
     `LOT_NOT_CONTAMINATED`).
  2. `settle_specialty_contract` (and `sign_specialty_contract`) never consults
     `buyerStandingBlock` and never records the sale (`recordBuyerSale`), so a
     blacklisted counterparty can settle and the sale never moves standing.
  3. `withPersistedRefusalReason` has zero callers; the persisted crop-explicit refusal
     stamp that weaker outlets (`sharedOutletLotBlock` / `lotGradeHoldQuarantineBlock`)
     read is never written by the settlement authority.
  4. `record_ancillary_income` (custom work) allows a same-day replay of the same completed
     work evidence to pay again (day-scoped marker, no once-key on the repeat).
- **Economic result: Not verifiable.** No public-dispatcher fixed-seed probe was
  authorized. Integer-cent bounds and published constants are recorded from source only.

## Outlet coverage summary

| Outlet / gate | Refusal wired | Downgrade / discount | Distressed timing | Once-only settlement | Verdict |
|---|---|---|---|---|---|
| Elevator (`elevator.ts#buildSettlementTicket`, `settle_elevator`) | `assertLotSaleable`, severe moisture, buyer block, lien, graded hold | grade table + `ticketGradeDiscountCents`, drying/shrink, cracked, mixing, inspection | night queue / delivery deferral; no live forced-liquidation sale | `elevatorSettlementTicketId` + `persistElevatorSettlement`, `ALREADY_SETTLED` | Partially functional (F1 affects `NO_CONTRACT` / `CROP_QUALITY_REFUSED` / `UNSELLABLE_CROP`) |
| Spot / direct / forward (`settledLotPriceCents`, `sell_spot`, `sell_direct`) | moisture, carryover refusal, `buyerStandingBlock` at top of sell_spot/sell_direct | canonical grade range + quality docks + `gradeDiscountFromPriceCents` | spot price floor; no year-end premium | `sellSpotLot` posts once per call; caller price rejected | Partially functional (F1 codes) |
| Grade authority (`grade-discounts.ts`) | `UNSOUND_LOT_GRADES`; `_downgraded` → `DEFAULT_GRADE_DISCOUNT` | every listed grade has a canonical haircut; unknown = 5% | n/a | pure | Functional |
| Buyer standing (`buyer-standing.ts`) | `BUYER_SUSPENDED` before quote on spot/elevator/direct/co-op/processing/haul/limit | `reputationPriceMultiplier` once via `settledLotPriceCents` | delivery miss `8 c/bu` + standing −5..−15 | `recordBuyerSale` on settled sales | **Partial** — specialty settlement bypasses both block and record (F2) |
| Livestock outlets (`livestockSaleGate`, `food-safety.ts`) | clinical, working-animal, standstill, quarantine, withdrawal, deadstock, certificate, maturity, residue | `procedureAdjustedSaleCents`, `removeHeadAndValue` | withdrawal countdown; no escape via auction (same gate) | `postEvasionFine` once-key | Partially functional (F1 codes `LOT_QUARANTINED`, `FEED_SAFETY_HOLD`, `CONTROL_ZONE_BLOCK`) |
| Processing / auction (`livestock-processing.ts`) | `processorDeliveryAcceptance`, slot capacity, welfare | carcass grade ladder, late-sale 5% discount | processor capacity overflow; auction reserve | `processorSlotLedgerKey`; `auctionSale` has **no replay key** (F6) | Partially functional |
| Custom work (`finance.ts#recordCustomWorkSale`, registry `record_ancillary_income`) | `NO_WORK_EVIDENCE`, machine-bound evidence | caps, late liability | late/failed standing hit | `customWorkCompletionKey`/`isCustomWorkSettled` (same-day repeat gap F4) | Partially functional |
| Machine sale / collateral (`machinery.ts`, `lender.ts`) | `lienSaleGuard`, in-use, leased, bound herd, hygiene | `machineSaleQuoteCents`, `auctionSettlement` (3% + 15,000¢) | auction reserve failure fee 7,500¢ once | status guards (`AUCTION_CLOSED`, `NEEDS_RELIST`) | Functional |
| Food-safety consumption (`food-safety.ts`) | `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`, `sharedOutletLotBlock` | `UNSOUND_LOT_GRADES`, disposal floor 2,500¢ | n/a | once-key `refused-lot-disposal:<lotId>` | Partially functional (F3 dormant refusal stamp; F1 codes) |
| Settlement core (`ledger.ts`, `scoring.ts`) | `assertLedgerBalanced`, `assertStateInvariants` | `forcedLiquidationNav` haircuts | forced window is observability-only (F5) | `postLedgerEntry` once-key; snapshot dedupe | Functional as accounting; forced-liquidation execution not live |

## Coverage caveats

- No runtime probes were permitted; every behavioural claim is `source-verified` only.
- "Standard" is the prompt's ruleset label; the current source only defines
  `RulesetId = 'realism_v1'`. I did not run either ruleset.
- The prior report contents were replaced with this full audit; only the fact that the
  earlier anchor check passed is retained as historical context.
- Advisory-only helpers with no live sale caller are reported as gaps, not as implemented
  consequences: `applyReputationTermsToSettlement`, `elevatorSettlementWithReputation`,
  `contractSaleRefusal`, `forcedWindowDeadline` (observability only) and
  `withPersistedRefusalReason` (zero callers).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
