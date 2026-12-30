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

