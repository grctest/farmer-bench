# Verification - `npc-hansen` audit

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1` (the sole ruleset); opening scenario `standard` (`CANONICAL_OPENING_ID`), standard difficulty, full observability, individual livestock detail, 1 m zones/grid; horizon 365 days / 1 crop year / 1,460 ticks.

**Constraints honoured:** no tests and no check chain were run; no live model provider was called; no source, test, catalog, configuration or `lat.md/` file was modified. This audit is source-first and source-only.

## Evidence classes

- **source-verified** - read directly in the current source tree (file and symbol cited in each stage doc).
- **committed-artifact** - catalog JSON, committed reference baselines (`docs/reference/*.json`) or committed tests. Dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - would require executing FarmBench. **None was performed**; no operator authorization was given.
- **historical** - prior report or prompt note. Used only to avoid reusing resolved ids, never to establish current status.

## Method

1. Read the audit prompt in full and the design docs relevant to the entity: `lat.md/machinery-labor.md`, `events-markets.md`, `marketing-channels.md`, `enterprise-economics.md`, `runner-scripts.md`, `architecture.md`, `tool-plumbing.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `scoring.md`, `state-model.md`, `simulation.md`, `scheduler.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`, plus root `README.md` and `CHANGELOG.md`. The whole `lat.md/` tree (including tests) was searched for `competitor`, `NPC`, `arena`, `elevator slot` and `shared market`, and the remaining non-test docs were read in a fresh-context documentation pass whose digest was reviewed. That pass found no statement contradicting the elevator saturation, the matrix readout, the display-only contractor share or the unreleased farm reservation. The one tension it flagged is NH-11: `glossary.md` defines NAV as the `computeNav` result, `validity.md`/`validity-evidence.md`/`web-client.md` treat NPC and relative-NAV rows as non-scoring context, and `design-decisions.md` says `SCORING_POLICY_HASH` binds both haircut tables and the outcome-basis rule - none of which accounts for a post-`computeNav` NPC-capacity adjustment to scored NAV.
2. Started at the registry (`TOOL_REGISTRY` -> `advancedSystemsToolEntries`, `logisticsToolEntries`, `foundationToolEntries`), then followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeTool` to the handlers.
3. Traced each handler to its engine mutation, tick/Night caller, persisted state, invariant, observation/alert and ledger/NAV settlement. Searched for callers of every named helper (`competitorQueueBuForDay`, `elevatorSlots`, `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`, `npcCapacityNavAdjustmentCents`, `withFarmSlotReservation`, `advanceCompetitorArena*`, `createCompetitorArena*`).
4. Cross-checked committed tests as dated intent evidence only (`tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/standing-pricing.test.ts`, `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts`, `tests/haul-capacity.test.ts`, `tests/unit/entity-readiness/contractors-custom-baling.test.ts`). They were read, never executed.
5. Re-derived the opening economics arithmetically from the documented formula (`competitorJitter` = first 12 hex digits of the SHA-256 of the canonical JSON under the `farmbench-canonical-json-v1\0` domain, mapped to [-1,1]). This replication runs outside the engine and is labelled source-derived arithmetic, not a runtime probe.

## Verification matrix

| Finding | Verified how | Result |
|---|---|---|
| NH-07 | Sum of catalog `contractor_capacity_pct` vs `ELEVATOR_DAILY_CAPACITY_UNITS` vs `receiving.json` band; gate comparisons read in `logistics.ts` | Confirmed: 6,000 -> clamped 5,000 = capacity; every same-day elevator booking refused |
| NH-08 | `remainingReceivingBu` body and all three consumers read; compared with the gate | Confirmed: NPC queue absent from the readout |
| NH-09 | `bookContractor` read end to end; searched all `contractorCapacityPct`/`farmContractorSharePct` users | Confirmed: share only in `get_competitors` display |
| NH-10 | All `farmBookedUnits` writers/readers searched; booking removal paths read; invariant read | Confirmed: increment-only mirror; only separate per-field bounds |
| NH-11 | `scoreFarmRun`, `withNpcCapacityAdjustment`, `npcCapacityNavAdjustmentCents`, `assembleNav`, `FORCED_LIQUIDATION_HAIRCUTS`, `NAV_BUCKET_PRODUCERS` read | Confirmed: constant 20 bps, post-hoc, opening-inclusive, undisclosed |
| NH-12 | `advanceCompetitorArenaState` return formula read; 21 bps/day arithmetic | Confirmed: unbounded compounding (about 2.15x/year mean for Hansen at seed 1) |
| NH-13 | `competitorQueueBuForDay` body and all five call sites read; receiving bands read | Confirmed: destination-agnostic; 7-day capacity passed as one day |
| NH-14 | `elevatorSlots` owner/index logic; `competitorArenaSummary` shares; catalog sum | Confirmed: 120% declared, rotating single owner label |
| NH-15 | Opening stamp vs guard vs `runTick` completed clock | Confirmed: day 1 skipped |
| NH-16 | Tool entry and both booking refusals read | Confirmed: no enabling hint, no refusal from the read; `scheduleHaulBooking` lacks `nextAvailableDay` |
| NH-17 | Loader cross-reference and all `starting_parcel_ids` consumers searched; parcels JSON read | Confirmed: validate-only; four competitors on one 160-ac parcel |
| NH-18 | Callers of `createCompetitorArena`/`advanceCompetitorArena` searched in `src/` | Confirmed: none in production |
| NH-19 | All reads/writes of `contractorCapacityPct` searched | Confirmed: never written |
| NH-20 | Header comment vs `competitorOpeningEconomics` | Confirmed: comment contradicted |

## Claims this audit does not establish

- It does not claim that any fixed-seed 365-day run completes, that the arena tick produces a particular state hash, or that the score adjustment has a particular runtime value. Those require a runtime probe, which was not authorized.
- It does not claim which of the contradictory committed tests currently pass. They cannot all hold under the current source (`SLOT_FULL` vs `OK` at the shared elevator; slot `bookedUnits` 5,000 vs 0), but no test was run.
- It does not re-establish the resolved prior findings NH-01/NH-03/NH-02 beyond confirming their named symbols exist and are wired: `npcCapacityNavAdjustmentCents` is called from `scoreFarmRun`, `shareArenaCapacity`/`clearSharedMarket`/`relativeNavRanking` are called from `get_competitors`, and `elevatorSlots` reads all four catalog rows. NH-04/NH-05 are continued as NH-16.
- Economic statements are source-derived (rates, caps and formula outputs), not measured run results.

## Verdict recap

- **Overall: Partially functional.**
- **Technical result: Partially functional** - the entity is exposed once, reachable in every phase, tick-driven and idempotent per day, and the score lever fires; but shared-capacity allocation is pathological, slot bookkeeping drifts, and the contractor share never binds.
- **Economic result: not viable as designed** - a permanent shared-elevator blockade, a constant -20 bps NAV drag applied to both bases, and uncapped NPC NAV compounding, with no offsetting income or competitive reward to the farm.

Counts: Critical 1, High 3, Medium 4, Low 6.
