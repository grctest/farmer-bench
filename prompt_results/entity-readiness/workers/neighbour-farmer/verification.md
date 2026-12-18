# Verification / method — neighbour farmer entity audit

## Persona and constraints

- Fixed seed: `farmbench-audit-neighbour-hansen-01` · ruleset `standard` · opening scenario `default home-place farm` · horizon 365 days. These parameters are recorded with every claim; no seed-1 or generic reference profitability is assumed.
- **No tests were run** (`bun test`, check chain and CI were explicitly forbidden by the operator). **No fixed-seed dispatcher probe was performed** (no operator authorization), so runtime behavior was not re-probed. **No live model provider / LLM API** was invoked. No subagents were spawned.
- Only report markdown under `prompt_results/entity-readiness/workers/neighbour-farmer/` was written; source, tests, catalogs, config and `lat.md/` were not modified.
- Prior files in the target folder were treated as **historical** leads only; the current findings were re-derived from current source/docs.

## Evidence classification used

| Label | Meaning | Used here |
|---|---|---|
| **source-verified** | Claim derived from a current file/symbol read in this session | All stage-matrix rows and all findings |
| **committed-artifact** | Dated evidence in tests/reference artifacts; not proof of today's runtime | Reference-year/test expectations, flagged where relied on |
| **runtime-probed** | A dispatcher/harness run observed in this session | None |
| **historical** | Prior report content retained as a lead | Prior folder README/findings (superseded) |

Source-derived arithmetic was used only where it proves an impossibility (the NF-06 elevator booking contradiction), never to claim a call succeeded.

## Docs read first (as required)

`lat.md/` non-test markdown directly under the directory: `community-welfare.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `crop-operations.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `.cache/**` were excluded; `plans/`/`deferred/` were not used to establish status.

## Source trace actually executed (read-only)

1. **Registry surface** — `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (duplicate throws), `providerVisibleTools`, `#availableToolsForState`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS`, `#TOOL_ARG_KEYS_BY_NAME`.
2. **Catalogue identity** — `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `#assertCommunityReferences`; `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/catalog/data/competitors/competitors.json`; `src/farmbench/engine/community.ts#createNeighbourState`, `#findNeighbour`; `src/farmbench/engine/scenario.ts#buildStartingState`.
3. **Community tools** — `src/farmbench/tools/registry/community.ts`: `get_reputation`, `get_community`, `trade_with_neighbour`, `share_equipment`, `return_equipment`, `donate` + `donationPreconditions`/`commitDonation`, `file_complaint`, `respond_to_complaint`, `get_drift_risk`, `mirrorNeighbourStanding`, `neighbourPriceCents`.
4. **Engine standing/complaints** — `src/farmbench/engine/community.ts`: `communityStandingBand`, `communityStandingMultiplier`, `communityTermsMultiplier`, `adjustNeighbourStanding`, `recordNeighbourComplaint`, `complaintStandingDelta`, `driftComplaintRisk`, `sprayDriftDecision`, `recordDriftComplaintAtMagnitude`, `waterSetbackGate`, `communityReport`, `communityObservationBlock`, `applyCommunityComplaintEvents`, `resetFoodBankIntake`.
5. **Reputation/negotiation** — `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#recordCommunityReputation`, `#regulatorStandingView`; `src/farmbench/engine/negotiation.ts#counterpartyKind`; `src/farmbench/engine/credit.ts#lenderStandingTermFactor` (callers checked).
6. **Spray drift live callers** — `src/farmbench/tools/registry/field-work.ts` (~392-416); `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, `#sprayComplaintMagnitude`; `src/farmbench/engine/crop-operations.ts` and `spray-ticket-terms.ts` call sites; `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`.
7. **Elevator/slots/settlement** — `src/farmbench/engine/competitor-arena.ts#competitorBookedUnits`, `#elevatorSlots`, `#advanceCompetitorArenaState`; `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport`; `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay`, `#withFarmSlotReservation`, `schedule_delivery` gate, `#receivingCapacityBu`; `src/farmbench/catalog/data/grain-handling/receiving.json`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `#applyReputationTermsToSettlement`.
8. **Settlement/observation/invariants/scoring** — `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (standing overlay ~629-652); `src/farmbench/engine/observe.ts#buildObservation` and `observe-views.ts` community slices; `src/farmbench/engine/state/invariants-community.ts`, `invariants-advanced-systems.ts`; `src/farmbench/engine/finance/lifecycle-night.ts` (Night callers).
9. **Capacity consumer search** — all `onLoanTo` references in `src/farmbench`; `src/farmbench/engine/scheduler/capacity.ts` machine predicates; all `recordDriftComplaint`/`sprayDriftDecision`/`waterSetbackGate` callers.

## Caller / live-wire search results (key negatives)

- `waterSetbackGate` — only caller `get_drift_risk` (read): advisory-only → `NF2026-07`.
- `onLoanTo` — written in `share_equipment`, cleared in `return_equipment`, read by invariants and presentation only; **no** capacity/scheduler consumer → `NF2026-02`.
- `counterpartyKind('neighbour-*')` → `unknown`; no static `COUNTERPARTY` neighbour key → `NF2026-04`.
- `trade_with_neighbour` — no standing precondition/refusal → `NF2026-05`.
- `donate` — farm kind rejected by `DONATION_COUNTERPARTY_KINDS` → `NF2026-06`.
- `get_drift_risk` — no notification writer; `spray_field` has a drift hold but no notice gate → `NF2026-03`.

## Committed-artifact caveats (not runtime proof)

- `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts` **NF-06** (~323-352) expects `schedule_delivery bushels=2500` to return `OK` while its `createCompetitorArenaState` fixture gives 5,000 NPC bu booked against a 5,000-bu `elevator` receiving cap. Current source arithmetic (`competitor-arena.ts#elevatorSlots` pools 6,000 NPC units into every slot, capped 5,000; `logistics.ts#schedule_delivery` gate at ~1349) makes that case `SLOT_FULL`. This is a dated test expectation, not proof of current behavior; no test was run. It is the same arithmetic mismatch recorded as `npc-prairie#NP-11`.
- The committed acceptance test reuses IDs `NF-01..NF-14` for post-remediation checks (equipment fee/loan, integer quantity, competitor seeding, NPC capacity, NPC occupancy, drift exposure, complaint response, magnitude bounds, grade gates, reputation mirror, observation). These **do not map 1:1** to the original findings-index IDs `NF-01..NF-06` quoted in the prompt's caveat. Where the prompt caveat says those six were open, this audit re-derived each from source: notification (still open, `NF2026-03`), lend/borrow capacity (still open, `NF2026-02`), counterparty classification (still open, `NF2026-04`), trade standing precondition (still open, `NF2026-05`), farm donation (still open, `NF2026-06`), water setback (still open, `NF2026-07`); standing-adjusted terms and named standing authorities were verified resolved.

## Verdict restated

Technical support **Partially functional** (2 High, 1 Medium, 4 Low). Economic outcome **not established from one seed**; no runtime success is claimed. Stage results and evidence are in `01-exposed.md` … `07-repeatable-economical.md`; exact fixes and regression scenarios in `findings-and-fixes.md`.
