# Verification — NPC-competitor benchmark farmer

## 1. Method and constraints honoured

| Requirement | Status |
| --- | --- |
| Read the full prompt `prompts/scenario-prompts/109-npc-competitor-benchmark-farmer.md` before work | Done; all 70 lines read. |
| Read non-test Markdown directly under `lat.md/`, root `README.md`, `CHANGELOG.md`; focus on `events-markets#Supply shocks and competitors`, `scoring`, `marketing-channels#Elevator and freight`, `runner-internals#Scripted dispatch...`, and treat `tool-catalog/tool-plumbing/tools` as implementation map | Done via targeted section reads plus direct grep; `lat.md/tests/**` and `lat.md/.cache/**` were not used for current status. `plans/` and `deferred/` were not consulted. |
| Adopt persona with fixed seed, ruleset, opening, horizon; record competitors as scripted actors with no live farm-state access | Done in `README.md#Persona / run frame`. Seed `'7'`, `realism_v1`, `standard`, 365 days / 1,460 ticks. |
| Work source-first; prior reports only as historical leads | Done. Current findings were derived from `src/farmbench` before any `prompt_results/` file was opened (the one sales-readiness occupancy doc was read afterwards as a lead). |
| No `bun test`, check chain, or live model provider | **Honoured.** No test command was run. |
| Fixed-seed dispatcher probe only with explicit operator authorisation | **Skipped.** No probe run; runtime behaviour is explicitly marked not re-probed everywhere it matters. |
| Do not modify source/tests/catalog/config/`lat.md`; write only to the target report folder | **Honoured.** Only the eight markdown files in `prompt_results/agent-readiness-v6/npc-competitor-benchmark-farmer/` were written. |
| Deliverables: README index, one doc per section-3 stage, findings-and-fixes.md, verification.md; evidence matrix + complete trace per stage; severity ranking with exact fixes and positive/negative regression scenarios | Done. See §5. |

## 2. Current-source symbols directly read

| Area | Symbols / lines verified |
| --- | --- |
| Arena engine | `engine/competitor-arena.ts` (full, 1–334): `#bookedUnitsForContractorPct` 28–31, `#competitorBookedUnits` 34–38, `#DAILY_RETURN_BPS` 41–47, `#competitorJitter` 51–54, `#competitorOpeningEconomics` 57–79, `#competitorState` 81–101, `#elevatorSlots` 110–150, `#createCompetitorArenaState` 153–169, `#createCompetitorSystem` 172–178, `#publicCompetitorRows` 185–192, `#competitorArenaSummary` 200–263, `#advanceCompetitorArenaState` 266–334. |
| Runner competitor helpers | `runner/competitors.ts` (full, 1–316): `#competitorFarm` 48–68, `#createCompetitorArena` 71–86, `#advanceCompetitorArena` 94–134, `#clearSharedMarket` 162–205, `#shareArenaCapacity` 223–257, `#relativeNavRanking` 273–307, aliases 309–316. |
| Validity/report | `validity/competitors.ts` (full, 1–51): `#RelativeNavEvidence` 22–29, `#relativeNavEvidence` 33–51. |
| Wiring | `runner/dispatcher.ts:23, 435–466` (notably 450–454); `engine/facade.ts:190–219, 290–331` (notably 197–205, 311–313); `engine/systems.ts:65, 130–152, 201–202`; `engine/tick.ts:26–43`. |
| Tools | `tools/registry/advanced-systems.ts:2937–3071` (`get_competitors`), `tools/registry/foundation.ts:211–248, 900–1034, 1228–1270` (`get_shared_market`, `get_elevator_slots`), `tools/registry/logistics.ts` (key ranges 95–189, 270–545, 548–572, 665–735, 792–935, 1330–1400), `tools/registry/machinery/hire-contractor.ts:700–744`, `tools/registry/observe.ts:1713–1766`, `tools/registry.ts:844–905, 960–1099`. |
| Engine capacity/settlement | `engine/contractor-capacity.ts:355–444` (`#bookContractor`), `engine/scoring.ts:1248–1338` (`#npcCapacityNavAdjustmentCents`, `#scoreFarmRun`), `engine/observe-views.ts:1935–1969, 5810–5825`, `engine/observe-alerts.ts:3268–3282`, `engine/state/advanced-systems-state.ts:174–199`, `engine/state/invariants-advanced-systems.ts:710–751`, `engine/state/opening-scenarios.ts:1–60`, `engine/state/types.ts:524`. |
| Catalog/committed artifacts | `catalog/data/competitors/competitors.json` (4 definitions, 35/20/55/10 %), `catalog/data/grain-handling/receiving.json` (per-key capacities), `README.md` (full), `CHANGELOG.md:65`, `lat.md/events-markets.md:39–45`, `lat.md/runner-internals.md:55–61`, `lat.md/scoring.md` (relative/board sections), `lat.md/marketing-channels.md:71–105`, `lat.md/validity-evidence.md:47`, `lat.md/season-workflows.md:11–17`. |

## 3. Caller / no-caller checks (static grep of `src/farmbench`)

| Symbol | Production callers found | Consequence |
| --- | --- | --- |
| `createCompetitorArenaState` | `engine/facade.ts:200` only (plus public re-exports) | Arena created at run open. |
| `advanceCompetitorArenaState` | `engine/competitor-arena.ts:176` via `createCompetitorSystem`; system wired at `dispatcher.ts:453` and `facade.ts:313` | Live tick. |
| `competitorArenaSummary` | `advanced-systems.ts:2984`, `foundation.ts:921`, `observe-views.ts:1946, 5818`, `_elysia/.../observation.ts:3747` | Observable. |
| `competitorBookedUnits` | `competitor-arena.ts:119, 287` only | Booked units computed inside arena engine. |
| `competitorQueueBuForDay` | `logistics.ts:469, 560, 677, 1347, 1357` | Elevator contention enforced. |
| `withFarmSlotReservation` | `logistics.ts:765, 1391` | Farm mirror written, never released (F109-06). |
| `shareArenaCapacity` | `advanced-systems.ts:2979` **only** | Published, not applied to `bookContractor` (F109-01). |
| `clearSharedMarket` | `advanced-systems.ts:3001` **only** | Basis published, not settled (F109-03). |
| `relativeNavRanking` | `advanced-systems.ts:3007`, `validity/competitors.ts:37` | Rank read-only; absent from score/board. |
| `relativeNavEvidence` | **none** | Published helper; no V-gate consumer. |
| `npcCapacityNavAdjustmentCents` | `scoring.ts:1317, 1323` | Occupancy adjustment reaches official score. |
| `bookContractor` | `custom-job-market.ts:154`, `hire-contractor.ts:546, 716` | No arena input at any site (F109-01). |
| `advanceCompetitorArena` / `createCompetitorArena` (runner) | **none** (definitions, aliases and re-exports only) | Published helpers, not live loops; doc drift F109-07. |
| `remainingReceivingBu` / `receivingDestinationCapacities` | `logistics.ts:903, 908, 927` and internal | Subtract farm bookings only (NPC-02). |
| `DAILY_RETURN_BPS` | one definition `competitor-arena.ts:41–47`; re-exports in runner/validity | F109-02 resolved. |

These are static results. They do **not** prove a dispatcher path succeeds at
runtime; no probe was run.

## 4. Evidence-label census

- **source-verified**: all stage-matrix rows and all seven findings (current source/catalog read this audit).
- **committed-artifact**: catalog JSON values, `README.md`, `CHANGELOG.md:65` and the `lat.md/*.md` intent statements; cited only as dated intent.
- **runtime-probed**: **none** (no tests/probe/provider).
- **historical**: prior `prompt_results/` audits used only as leads; no current status taken from them.

## 5. Deliverable completeness

| File | Evidence matrix | Complete trace (tool/schema/registration/predicate/handler/mutation/caller/state/invariants/observation/ledger/symbol/class) |
| --- | --- | --- |
| `README.md` | Stage verdicts + findings summary | Persona/legend/index |
| `01-opening.md` | 6 rows | 9 rows |
| `02-tick.md` | 7 rows | 9 rows |
| `03-contention.md` | 7 rows + arithmetic | 9 rows |
| `04-choice.md` | 6 rows | 9 rows |
| `05-reporting.md` | 7 rows | 9 rows |
| `findings-and-fixes.md` | 7 ranked findings, each with exact fix + positive and negative regression scenario; `Resolved since prior audit` subsection | — |
| `verification.md` | This file | — |

## 6. Re-audit guard confirmation

- **Not re-reported as open:** live tick wiring; elevator-slot gate enforcement;
  relative rank excluded from official score/board; canonical `DAILY_RETURN_BPS`
  (F109-02); per-bushel queue/idle-cost occupancy in `elevatorBuyerAlternatives`.
  Each is confirmed current and listed in `findings-and-fixes.md#Resolved-since-prior-audit`.
- **Still-open item confirmed at its current symbol owner:** F109-01 / NPC-01 —
  `engine/contractor-capacity.ts#bookContractor` (363–436) has no arena input;
  `runner/competitors.ts#shareArenaCapacity` (223–257) is consumed only by the
  `get_competitors` readout.
- The prompt's second still-open item, NPC-02, was re-derived at current symbols:
  the gate (`logistics.ts#scheduleDeliveryTool:677–692`) enforces NPC occupancy,
  but `logistics.ts#remainingReceivingBu` (151–166) and
  `observe.ts#getMarketOffersTool` (1748–1750) do not reflect it.

## 7. Limitations

- No runtime evidence: the impossibility result in `03-contention.md` is
  source-derived arithmetic; it proves the published and applied contractor
  shares cannot coincide, but does not prove a specific dispatcher call succeeds
  or fails at runtime.
- The persona's seed/ruleset/opening/horizon were used only to frame static
  inspection. Profitability against NPC NAV/standing was neither measured nor
  asserted.
- A fresh arena is rebuilt per `createRun`; "repeatable" is a construction fact,
  not a replay hash comparison (no probe).
