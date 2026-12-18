# Verification — elevator buyer source audit

## Method

1. Read the prompt in full (`prompts/plan-prompt/workers-14-elevator-buyer.md`).
2. Read the allowed design docs first: every non-test `lat.md/*.md` (focus: `marketing-channels`, `crops`, `finance`, `community-welfare`, `enterprise-economics`, `events-markets`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used to establish current status.
3. Adopted the persona/evidence frame: seed `farmbench-audit-elevator-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days / 1,460 ticks / 4 phases per day.
4. Re-derived reality from current source: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched callers of every named helper.
5. Treated the prior folder's files and `core_plans/_work/findings_index.jsonl` / digests as **historical leads only**; current status was established from source.

## Not run (explicitly forbidden or unavailable)

- `bun test`, `npm test`, any test harness, the full check chain, CI checks.
- A fixed-seed dispatcher probe (no operator authorization).
- Any live model provider / LLM API.
- No source, test, catalog, config or `lat.md/` file was modified; only the report folder was written.

## Symbol-resolution table (all **source-verified** unless noted)

| Prompt-cited symbol | Current file / location | Status |
|---|---|---|
| `engine/elevator.ts#buildSettlementTicket` | `src/farmbench/engine/elevator.ts:922` | Live; called by `logistics.ts:873,2001`, `community.ts:721,1091` |
| `engine/elevator.ts#buyerDispositionForMoisture` | `elevator.ts:509` | Alias of `elevatorMoistureDisposition` (`:384`); live via `assertLotSaleable` and the sell-spot/matrix gates, not a standalone tool |
| `engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU` | `elevator.ts:54` | Live: `crop-haul.ts#haulHandlingFeeCents:103` → `applyHaulWorkOrder:555` posts storage/cash; published in `observe-views.ts:1972` |
| `engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` | `elevator.ts:44` | Live: matrix queue throughput (`logistics.ts:510`), `work-order-planning.ts:590`, observation `:1970` |
| `engine/reputation.ts#COUNTERPARTY` | `reputation.ts:16` | Live; `elevator = 'elevator'`, `elevatorStaff = 'elevator-staff'`; both seeded by `createReputationState:518` |
| `engine/negotiation.ts#counterpartyKind` | `negotiation.ts:32` | Live; classifies both elevator ids as `'buyer'` |
| `tools/registry/advanced-systems.ts#negotiationToolEntries` | `advanced-systems.ts:3104` | Live; filtered from `advancedSystemsToolEntries` (includes `open_negotiation`, `settle_negotiated_sale`, `get_negotiation_status`) |
| `tools/registry/foundation.ts#foundationToolEntries` (`get_elevator_slots`) | `foundation.ts:241–248`, handler dispatch `:1263`, `elevatorSlotReport:1015` | Single registration, domain `competitors`, phase `*`, not a placeholder |
| `tools/registry/community.ts#communityElevatorSlotEntry` | `community.ts:409` | Navigation alias returning the foundation entry; no duplicate registration |
| `catalog/community.ts#loadCommunityCatalog` | `catalog/community.ts:9` | Live; loads neighbours + landlords only — no buyer person (ELEV-M1) |
| `engine/observe.ts#buildObservation` | `observe.ts` + `observe-views.ts#buildSalesObservationSlices` (`elevator` slice at `observe-views.ts:1952`) | Live; elevator slice conditional on `state.competitors.elevatorSlots.length > 0` (seeded at opening) |
| `engine/tick.ts#runTick` | `tick.ts` | Live; `createCompetitorSystem` (`competitor-arena.ts:172`) advances arena/slots daily |
| `engine/ledger.ts#postLedgerEntry` | `ledger.ts:150` | Live; balance check `:187`, monotonic `POST-` id `:250`, once-key dedupe `:477` |
| `engine/scoring.ts#scoreFarmRun` | `scoring.ts:1291` | Live; `computeNav:1032` folds cash, inventory, receivables (`scoring.ts:771–811`) |
| `engine/state/invariants.ts#assertStateInvariants` | `invariants.ts:127` | Live; calls `assertElevatorSettlements(state)` at `:169` (guard defined `:761`) |
| `engine/buyer-standing.ts#buyerStandingKey` | `buyer-standing.ts:27` | Live; folds `elevator-staff`, `spot_elevator` → `elevator` |
| `engine/elevator.ts#elevatorSettlementTicketId` / `#persistElevatorSettlement` | `elevator.ts:1215`, `:1237` | Live in `settle_elevator` (`:1439`, `:2027`); replay guard `:1449` |

## Cross-checks performed

- **Exposed:** `TOOL_REGISTRY` uniqueness asserted at `registry.ts:908–917`; `providerVisibleTools():968` filters placeholders; `exportToolSchemas():1157` uses the same admission set; `availableToolsForState():1054` applies phase + domain + state gates. `get_elevator_slots`, `get_elevator_matrix`, `schedule_delivery`, `haul_load`, `settle_elevator`, `open_negotiation`, `settle_negotiated_sale`, `get_reputation` all resolve to exactly one registered definition (aliases resolve via `resolveToolName`).
- **Reachable:** `spot_elevator` row in `catalog/data/markets/markets.json:16–41` with `delivery_slots: ['morning','afternoon']`; `deliverySlotsForDest`/`deliveryWithinHours` (`logistics.ts:242–268`) gate `schedule_delivery` and `haul_load`; NPC slots seeded at opening (`competitor-arena.ts:165`) and advanced daily (`:172–177`).
- **Executed/Effective:** full settlement trace in `logistics.ts#settle_elevator` — replay guard, `assertLotSaleable`, lien gate, `NOT_AT_ELEVATOR` + queue position, `gradedLotSettlementBlock`, buyer standing block, `settledLotPriceCents` + `applyReputationTermsToSettlement`, shrink/drying/cracked/mixing/mycotoxin/inspection, `sellSpotLot`, reconciliation, `persistElevatorSettlement`. Every gate failure returns the pre-call `state` unchanged.
- **Settled:** 3¢/bu handling posts once at haul completion (`crop-haul.ts:555` behind `hasHaulReceipt`), freight posts at `haul_load` (`logistics.ts:1230`), sale posts via `sellSpotLot` (`markets.ts:932`), queue idle posts at `logistics.ts:1967`; `settle_elevator` reconciles ticket net to posted cash before persisting.
- **Failure paths:** wet lot → `ELEVATOR_REJECTED` with `manage_storage/dry_batch`; overbooked day → `SLOT_FULL` with `nextAvailableDay`; out-of-hours → `OUT_OF_HOURS`; replay → `ALREADY_SETTLED` (handler) plus content-addressed dispatcher idempotency (`dispatcher.ts:922`); reconciling mismatch → `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state.
- **Negotiation:** `neg-buyer-standard` profile verified at `catalog/data/negotiation/profiles.json:19–33`; buyer profile forces `counterpartyId = elevator-staff` (`advanced-systems.ts:447–452`); status redaction publishes `expiresDay`, `maxRounds`, `relationshipFactor`, `acceptedBand` (`advanced-systems-negotiation.ts:32–54`); expiry deadline with `get_negotiation_status` enabling tool (`observe-alerts.ts:802–817`).

## Evidence classification summary

- **source-verified:** all stage matrices, gate traces and the seven findings in `findings-and-fixes.md`.
- **committed-artifact:** `markets.json` channel row, `profiles.json` boundary, `grain-handling/receiving.json` capacity bands, `authority-map.ts` legacy-calculator note, prior `core_plans` finding IDs.
- **runtime-probed:** none.
- **historical:** prior `prompt_results/entity-readiness/workers/elevator-buyer/*.md`, `core_plans/_work/findings_index.jsonl`, `core_plans/_work/digests/C15-workers.md`, `ux_playwright/specs/plan-prompt/workers-14-elevator-buyer.e2e.ts` — used to locate candidate probes only.

## Limitations

Source-derived arithmetic can prove a gate absence (ELEV-H1), a missing catalog entity (ELEV-M1), a preview/settlement mismatch (ELEV-M2) and read disagreements (ELEV-L2), but cannot prove that a dispatcher path succeeds, that a 365-day run reaches terminal state without harness faults, or that the elevator buyer is profitable. Those remain **not verifiable** in this source-only audit.
