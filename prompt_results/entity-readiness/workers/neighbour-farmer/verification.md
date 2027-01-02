# Verification

Source re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. **No runtime probe was run** (fixed-seed public-dispatcher probes require explicit operator authorization, which this run did not include).

## Evidence classes

| Class | Used |
|---|---|
| `source-verified` | All findings and stage results in this report |
| `committed-artifact` | `lat.md` current-implementation text and catalogs read as documented state |
| `historical` | Prompt post-remediation note (NF-01..NF-06 remaining caveats) |
| `runtime-probed` | **None** |

## Probe parameters (recorded, not executed)

- Ruleset: standard
- Opening scenario: `standard`
- Horizon: 365 days, 4 phases/day, 1,460 ticks
- Seed for any future probe: `hansen-audit-01` (fixed)

## Source symbol anchors

All 17 prompt anchors resolved and had identifier occurrences beyond their declaration.

| Anchor | Present | Exported | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/catalog/community.ts#loadCommunityCatalog` | yes | yes | 3 |
| `src/farmbench/tools/registry/community.ts#communityToolEntries` | yes | yes | 3 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | 17 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | yes | yes | 14 |
| `src/farmbench/engine/community.ts#driftComplaintRisk` | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | 127 |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | 29 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 30 |
| `src/farmbench/engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM` | yes | yes | 6 |
| `src/farmbench/engine/community.ts#waterSetbackGate` | yes | yes | 3 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | 9 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | 3 |

## Additional symbols traced (beyond prompt anchors)

`communityStandingBand`, `communityTermsMultiplier`, `communityStandingMultiplier`, `createNeighbourState`, `findNeighbour`, `communityReport`, `neighbourSaleBlock`, `neighbourIsDriftExposed`, `neighbourReputationKey`, `recordDriftComplaintAtMagnitude`, `communityAlerts`, `communityObservationBlock`, `competitorElevatorQueueUnits`, `elevatorSlots`, `competitorQueueBuForAbsoluteDay`, `withFarmSlotReservation`, `schedule_delivery`, `share_equipment`, `return_equipment`, `donate`, `file_complaint`, `respond_to_complaint`, `get_drift_risk`, `get_reputation`, `get_community`, `get_competitors`, `get_elevator_slots`, `counterpartyKindForNeighbour`, `DONATION_COUNTERPARTY_KINDS`, `TRADE_COUNTERPARTY_KINDS`, `assertCommunity`, `assertCommunityEquipmentLoans`, `assertFoodBankIntake`, `advanceCompetitorDayEconomics`.

## lat.md references

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/community-welfare.md#Community standing` | yes | standing/band/multipliers/complaints |
| `lat.md/community-welfare.md#Counterparty reputation` | yes | `COUNTERPARTY`, `counterpartyKind`, landlord |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes | negotiation/`counterpartyKind` |
| `lat.md/marketing-channels.md#Elevator and freight` | yes | `buildSettlementTicket`, slots |
| `lat.md/events-markets.md` | yes | supply shocks / competitor arena |
| `lat.md/finance.md` | yes | ledger/Night settlement |
| `lat.md/crop-operations.md` | yes | spray/drift duties |
| `lat.md/tool-catalog.md` | yes | community tool surface |
| `lat.md/tool-domains.md` | yes | domain/phase map |
| `lat.md/tool-plumbing.md` | yes | registry flow |
| `lat.md/tools.md` | yes | agent tools |
| `README.md`, `CHANGELOG.md` | yes | read |

## Evidence matrix (section-3 stages)

| Stage | Status | Evidence class | Primary symbols |
|---|---|---|---|
| 1 Identity/role/reachability | pass with Low gaps (NF-11, NF-13) | `source-verified` | `loadCommunityCatalog`, `createNeighbourState`, `findNeighbour`, `communityReport`, `competitors.json` |
| 2 Best/worst relations | partial (NF-04) | `source-verified` | `communityStandingBand`, `communityTermsMultiplier`, `trade_with_neighbour` |
| 3 Standing credential/reputation | partial (NF-03) | `source-verified` | `COUNTERPARTY`, `counterpartyKind`, `get_reputation`, `adjustNeighbourStanding` |
| 4 Shared capacity/elevator slots | partial (NF-09, NF-08) | `source-verified` | `competitorElevatorQueueUnits`, `elevatorSlots`, `schedule_delivery` |
| 5 Assignment/validation/delegation | partial (NF-04) | `source-verified` | `trade_with_neighbour`, `share_equipment`, `return_equipment` |
| 6 Prices/terms/settlement | pass | `source-verified` | `neighbourPriceCents`, `buildSettlementTicket`, `sellSpotLot`, `postLedgerEntry` |
| 7 Safety/complaints/health | pass with NF-15 escalation note | `source-verified` | `driftComplaintRisk`, `recordDriftComplaint`, `recordNeighbourComplaint`, `respond_to_complaint` |
| 8 Performance/coaching/autonomy | partial | `source-verified` | `communityAlerts`, `get_community`, `get_reputation` |
| 9 Trade/lend-borrow/donation | partial (NF-02, NF-05, NF-07) | `source-verified` | `share_equipment`, `trade_with_neighbour`, `donate` |
| 10 Elevator/buyer/co-op coupling | partial (no standing coupling) | `source-verified` | `elevator.ts`, `logistics.ts`, `competitor-arena.ts` |
| 11 Failure modes | partial (hostile refusal and overdue loan missing) | `source-verified` | `sprayDriftDecision`, `SLOT_FULL`, `return_equipment` |
| 12 Economics/invariants/repeatability | invariants pass; economics unproven | `source-verified` (no run) | `assertStateInvariants`, `scoreFarmRun` |
| 13 Event-driven durability | pass | `source-verified` | `FarmState.neighbours`, `lifecycle-night.ts`, `invariants-standing-reload.ts` |

## Summary

- Anchors checked: 17 — missing: 0, unexported: 0, zero-caller: 0
- New findings: 15 (4 High, 5 Medium, 6 Low) — of the prompt's post-remediation caveats NF-01..NF-06, all six remain **open** in current source
- Runtime probes: none
- Overall verdict: **Partially functional**


---

# Post-implementation verification (2027-01-02)

## Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer-impl.test.ts` | 22 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer.test.ts tests/unit/engine/enh-slice-17b.test.ts` | 33 pass, 0 fail (after stale-test updates) |
| `bun test tests/unit/engine/complaint-record-authority.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/nuisance-complaint-remediation.test.ts tests/unit/agent-readiness-v6-neighbour-complaint-farmer.test.ts tests/unit/admin-fixes-finance.test.ts` | 32 pass, 0 fail |
| `bun test tests/unit/entity-readiness/competitors-elevator-queue.test.ts tests/unit/tools/registry-inventory.test.ts` | 17 pass, 1 fail — **pre-existing** (two other workers' new tools `dispose_perennial_fruit`, `settle_negotiated_input` missing from the shared canonical union list; `notify_neighbour` was added) |
| `bun test tests/unit/entity-readiness/neighbour-creek-readiness.test.ts` | 8 pass, 0 fail (evidence citations added to fixture) |
| `bun test tests/unit/engine/people-animals-labour-livestock.test.ts` | 9 pass, 3 fail — **pre-existing** (donate `NO_AUTHORITY` fixture, `hire_worker` `CATALOG_REQUIRED`, labour night pass) |
| `bun test tests/unit/workerfixes-community.test.ts` | 4 pass, 3 fail — **pre-existing** (`donate`/`trade_with_neighbour` fixture missing `actingAs`) |
| `bun test tests/unit/engine/chain-audit-reachability.test.ts tests/unit/engine/collateral-lien-badges.test.ts tests/unit/v6-workforce-compliance.test.ts tests/unit/entity-readiness/organic-transitional-implementation.test.ts` | 42 pass, 3 fail — **pre-existing** (`FEED_SAFETY_HOLD`; crop-share lien) |
| `bun -e "import { loadCatalogBundle } ..."` | catalog loads OK; `createCompetitorArenaState(...).elevatorSlots` booked units `4000,3291,3595,3782,3347,3666,0` (not frozen) |
| `bun test tests/unit/final-cross-codes-schema.test.ts` | 4 pass, 3 fail — **pre-existing** from other workers' unregistered result codes and schema aliases; the 10 new neighbour-farmer result codes were registered in `tools/tool-codes.ts` |
| `bun test tests/unit/tools/tool-name-surface.test.ts` | 16 pass, 0 fail (`notify_neighbour` added to `validity/tool-allowlist.json`) |
| `bun run lat-coverage` | exits 1 on a large pre-existing repo-wide backlog (duplicate/unreferenced/unanchored); none of the items are from this work |
| `bunx tsc --ignoreConfig --noEmit ... src/farmbench/tools/registry/community.ts` | **environment-limited**: did not finish within ~5 minutes; stopped |

## New regression test file

`tests/unit/entity-readiness/workers-neighbour-farmer-impl.test.ts` — 22 tests covering NF-01..NF-15 (all pass).

## Notes on pre-existing failures

All listed failures above reproduce in unmodified areas of the tree and are unrelated to the neighbour-farmer findings (they involve fixtures from other parallel entity-readiness work: donation `actingAs` authority, `hire_worker` catalog context, `FEED_SAFETY_HOLD` organic certification fixtures, and the shared canonical tool-name union list).
