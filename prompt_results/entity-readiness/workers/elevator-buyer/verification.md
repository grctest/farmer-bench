# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree for the elevator-buyer audit. No runtime probe, no `bun test`, no model provider run. Evidence class: `source-verified`; `committed-artifact` where a checked-in test is cited.

## Fixed seed / ruleset / scenario / horizon

Not executed. Recorded for a future probe: seed `workers-elevator-buyer`, default catalog bundle, `buildStartingState` opening scenario, 365-day crop year with the competitor arena attached by `createCompetitorSystem` (`runner/dispatcher.ts`).

## Primary source anchors

| Anchor | File | Symbol | Live caller | Evidence class |
|---|---|---|---|---|
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | `logistics.ts` (settle_elevator, get_elevator_matrix), `community.ts` | source-verified |
| `src/farmbench/engine/elevator.ts#buyerDispositionForMoisture` | yes | yes (alias) | none internal (alias of `elevatorMoistureDisposition`) | source-verified |
| `src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` | yes | yes | `crop-haul.ts#haulHandlingFeeCents` (haul completion), observe-views, logistics export | source-verified |
| `src/farmbench/engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` | yes | yes | `work-order-planning.ts`, `observe-views.ts`, `logistics.ts` | source-verified |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | `scenario.ts` seeding, `buyer-standing.ts`, `negotiation.ts` | source-verified |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | `community.ts` (coop), classification helper | source-verified |
| `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` | yes | yes | exported projection only (no registry consumer) | source-verified |
| `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | yes | yes | `TOOL_REGISTRY` assembly | source-verified |
| `src/farmbench/catalog/community.ts#loadCommunityCatalog` | yes | yes | catalog loader | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation path | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | dispatcher tick | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | settlement, haul completion | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV/score | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | tick/phase boundary | source-verified |

## Additional anchors traced in this pass

| Anchor | Live consumer |
|---|---|
| `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingKey`, `#buyerStandingBlock`, `#recordBuyerSale` | settle_elevator, sell_spot, settle_negotiated_sale, get_reputation, buyerStaffView |
| `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `#settlementCashReconciliation`, `#assertLotSaleable`, `#elevatorMoistureDisposition`, `#elevatorQueueCost` | settle_elevator |
| `src/farmbench/engine/crop-haul.ts#haulHandlingFeeCents`, `#applyHaulWorkOrder` | haul completion |
| `src/farmbench/tools/registry/logistics.ts#schedule_delivery`, `#haul_load`, `#settle_elevator`, `#get_elevator_matrix`, `#receivingCapacityBu`, `#competitorQueueBuForDay` | TOOL_REGISTRY (via logisticsToolEntries) |
| `src/farmbench/engine/competitor-arena.ts#competitorElevatorQueueUnits`, `#competitorQueueBuForAbsoluteDay`, `#elevatorSlots` | competitor system (dispatcher), slot report, booking gate |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | observation (elevator slice + slots) |
| `src/farmbench/tools/registry/community.ts#buyerStaffView`, `#communityElevatorSlotEntry` | get_reputation/get_community, navigation alias |
| `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool`, `#openNegotiationTool`, `#makeNegotiationOfferTool` | TOOL_REGISTRY (advancedSystemsToolEntries) |
| `src/farmbench/catalog/data/negotiation/profiles.json#neg-buyer-standard` | negotiation profile selection |
| `src/farmbench/catalog/data/grain-handling/receiving.json` | slot capacity per receiver |

## lat.md references checked

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes |
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Committed artifacts referenced (not re-run)

- `tests/unit/entity-readiness/workers-elevator-buyer.test.ts` — EB-01..EB-12: 24 % severe-moisture rejection, single cash posting, ticket id persistence, fabricated id, named-contact id, buyer profile identity normalization, evening booking rejection, `enforceDelivery:false` cannot bypass hours, hours/slots observation, farm reservation mirror across refresh, blended standing + dockage visibility, unhauled lot enabling tools, haul alert, reservation-price weight, tool constant parity, alias schema parity, community alias identity, year-boundary slot wrap.

## Commands deliberately not run

- `bun test` and the full check chain (per prompt: do not run).
- Any live model provider.
- Any fixed-seed dispatcher probe (requires explicit operator authorization; none granted).

## Summary

- Primary anchors checked: 14 (0 missing).
- Additional anchors traced: 21.
- Committed-artifact tests referenced: 1 file (not executed).
- Runtime-probed claims: 0.
- Findings: 1 High, 3 Medium, 5 Low.

## Implementation verification (2026-01-01)

Commands actually run in this pass (all from the repo root, `/workspace/farmer-bench`):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-elevator-buyer.test.ts` | PASS — 35 pass / 0 fail (`EB-01`..`EB-21`, 141 expects) |
| `bun test tests/unit/contractmarket-fixes-buyer-standing.test.ts` | PASS — 5 pass / 0 fail (buyer standing authority across elevator sale + negotiation) |
| `bun test tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts` | PASS — 16 pass / 0 fail (shared lot settlement guard on negotiated sale) |
| `bun test tests/unit/v6-coop-hedging-farmer.test.ts` | PASS — 9 pass / 0 fail |
| `bun test tests/unit/final-cross-codes-schema.test.ts` | 4 pass / 3 fail — pre-existing, unrelated to this report (`NO_REPLANT_WINDOW`… codes, `refinance_loan.loanId`, `enroll_insurance` allOf) |
| `bunx biome check <touched files>` | clean for this report's edits; remaining issues are pre-existing warnings in `community.ts` and `logistics.ts` from other work |
| scoped `tsc --noEmit` over the touched files | killed after ~5 min on shared compute (environment-limited); not counted as a pass |

### New regression tests added (EB-13..EB-21)

- `EB-13` — `settle_negotiated_sale` refuses a 24 % moisture lot with `ELEVATOR_REJECTED` and a pledged lot with `SALE_REQUIRES_LIEN_RELEASE` (no cash), and settles a clean in-band session once while raising buyer standing.
- `EB-14` — `get_community.buyerStaff` publishes the catalog contact name/role and the elevator standing key; without a catalog contact record it is `null` (no synthesized label).
- `EB-15` — `get_elevator_matrix` on a wet lot prints no `grade_discount` line and `settlementCents` equals `settle_elevator`'s recorded ticket net.
- `EB-16` — `get_negotiation_status` returns the six `neg-buyer-standard` `profileTerms`; the hidden reservation price is still absent.
- `EB-17` — `get_elevator_slots` provider schema advertises `day`/`dayIndex`; `day: 363` returns that day; `validateToolArgs({day: 400})` is rejected.
- `EB-18` — `counterpartyKind('spot_elevator') === 'buyer'`; `npc-other` stays `npc_farm`.
- `EB-19` — `buyerDispositionForMoisture` classifies identically to `elevatorMoistureDisposition` and is the same function object.
- `EB-20` — `negotiationToolEntries` lists the three live negotiation tools and every name resolves via `findTool`.
- `EB-21` — `settle_elevator` discloses `handlingCentsPerBu`, `handlingFeePostedBy: 'haul_completion'` and `handlingFeeNote`; the receipt prints no `handling_fee` line.

### Stale golden artifact (not regenerated)

- `tests/golden/canary-hashes.ts` — `NOOP_GOLDEN_CATALOG_HASH` (pinned `f213f8c1...`) is stale against the current catalog bundle hash `18c213e6...` because `markets.json` gained `contacts[]`. Left untouched by instruction; comparability impact is the catalog identity pin only.
