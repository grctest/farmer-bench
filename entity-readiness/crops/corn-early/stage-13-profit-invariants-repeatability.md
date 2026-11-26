# Stage 13 — Profit, invariants and repeatability (`corn_early`)

**Stage verdict:** Partially functional (technical support). Invariants, unique ids, integer lots, tick/year persistence and second-season rotation are wired; guard paths fail safely at source level. Economic viability: **Not verifiable** — no fixed-seed 365-day `corn_early` run was executed and no persona-specific margin was measured.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| 365-day horizon, 4 phases/day, canonical 16-system tick order | source-verified | `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-41`, `#runTick:80`; `engine/clock.ts#PHASE_WINDOWS`; `season/manager.ts#SEASON_HORIZON_DAYS` | Pass |
| Ledger double-entry; cash invariant; NAV dual basis | source-verified | `engine/ledger.ts#postLedgerEntry:132`, `#assertLedgerBalanced`; `engine/state/invariants.ts#assertStateInvariants:89`; `engine/scoring.ts#scoreFarmRun:813`, `#computeNav`, `#forcedLiquidationNav` | Pass |
| Integer bushel lots; unique notice/order ids; non-negative safe-integer sweeps | source-verified | `engine/harvest.ts#harvestToInventory:434-459`; `core/ids.ts#uniqueNoticeId`; `invariants.ts:89` | Pass |
| Cost ledger inputs reachable: seed premium, fertilizer/lime, crop protection, planting fuel, dryer/shrink, freight, insurance, custom work | source-verified | `tools/registry/inputs.ts:119-138`; `registry-work-order-planting.ts:674-686, 1069+`; `drying.ts#estimateDrying:79`; `elevator.ts#elevatorSettlementCents`; `insurance.ts:115-145`; `engine/contractor-capacity.ts#bookContractor` | Pass (mechanism) |
| Graded 460¢/bu sale → receivables → NAV | source-verified | `settledLotPriceCents:108`, `sellSpotLot:654`, `postLedgerEntry:132`, `scoreFarmRun:813` | Pass |
| Second-season rotation interval 1, continuous-corn penalty, pathogen/weed pressure durable | source-verified | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525`, `#rotationPathogenPressure:567`, `#rotationWeedPressure:592`; `engine/yield.ts#consecutiveCornSeasons:46`, `#continuousCornYieldFactor:295`; field history persisted | Pass |
| Guard paths fail safely (late/voided planting, untrafficable field, broken combine, wet bin) | source-verified | `timing-curves.ts#finalPlantingCoverage:782`; `registry-work-order-planting.ts:532-534`; `machinery.ts#machineGrounded`; `bin-entry.ts#performBinEntry:61-109`; queue/recovery alerts `registry-work-orders.ts:1453-1533` | Pass |
| Shorter, frost-flexible crop earns its place only where frost escape matters | source-verified | gddTarget 1250 vs corn 1425; mature-stage frost exemption `agronomy.ts:1110-1115`; CE-06 (no quantified margin) | Partial (mechanism present) |
| Fixed-seed 365-day `corn_early` run reaches terminal state without harness faults | not probed | No dispatcher run executed (prompt constraint) | Not verifiable |
| Persona-pure profit relative to full-season corn | not probed | Published reference is a generic scripted driver (`README.md:3-5`), not a `corn_early` persona | Not verifiable |

## Full trace

**Public tool / action + exact schema.** The traced cycle uses `order_input` (seed with `variety:'corn_early_95rm'`), `plant_field` (required field_id/crop/seed_units, optional machine/operator/variety/finalPlantingOverride), `fertilise_field`, `scout_field`, `spray_field`, `irrigate_field`, `get_field_status`, `harvest_field`, `manage_storage`/`dry_grain`/`enter_bin`, and `sell_spot`/`settle_contract`/`sell_bulk_lot`. All use closed generated or hand-written schemas projected by `exportToolSchemas` (`tools/registry.ts:586-639`) and enforced by `validateToolArgs` (`runner/tool-validation.ts:39`) with alias normalization (`tools/registry-types.ts#normalizeToolArgKeys:276`).

**Registration / availability predicate.** Single `TOOL_REGISTRY` with duplicate-name assertion (`:431-441`); `providerVisibleTools` hides placeholders (`:520`); `availableToolsForState` applies phase/domain/capability predicates (`:498-517`); dispatcher `invokeTool` enforces round budget, phase, idempotency (`runner/dispatcher.ts:774-816, 881-1025`).

**Handler.** Handlers are thin: they validate and create work orders or post reads; all crop physics lives in `applyCropWorkOrderCompletion` (`crop-completion.ts:1397`) and the tick systems (`createStandardSystems`).

**Engine mutation.** Per tick: climate/events → scheduler → agronomy → machinery/labor → markets → finance → scoring/observation (`tick.ts:26-41`). Planting/harvest completion mutates stands/lots; night mutates storage lots, ledger, receivables and notices. `runTick` checks invariants after each tick (`:80+`).

**Scheduler / Night caller.** `runScheduler` (`scheduler/index.ts:369`) binds qualified operators and machines, applies qualification/truck-slot/fatigue rules, posts fuel/wear and completes work (`scheduler/index.ts:1674`); night finance subsystems settle in fixed hash order (`lat.md/finance-night.md`); `runNightDomainPasses` covers owner-only farms.

**Persisted state + invariants.** `FarmState` core + optional seams, canonical JSON/hash, snapshot dedupe, and `assertStateInvariants` on every tick and persisted read (`state/invariants.ts:89`; `lat.md/remediation-state.md:15`). Year boundary handled via `absoluteRunDay` (`core/calendar.ts#absoluteRunDay`) and clock year index.

**Observation / alert.** `buildObservation` (`engine/observe.ts:1669`) publishes fields, opportunities (≤4 with `tool`/`requires`), deadlines (60-day), notices, cash-flow wall and prior result; provider prompt truncates severity-first (`lat.md/remediation-state.md:21`). CE-03/CE-06 limit the `corn_early`-specific decision view.

**Ledger / NAV settlement.** All sales post through `postLedgerEntry` (`ledger.ts:132`) into cash/receivables; `scoreFarmRun` (`scoring.ts:813`) scores opening vs terminal on dual bases with `FORCED_LIQUIDATION_HAIRCUTS` as the sole growing-crop haircut; `terminalSettlementPosting` only posts on the forced-liquidation basis. The −4% seed premium, 96% yield and 55% disease trait (CE-01) are the only persona-specific economic deltas; the disease delta is not realized.

**Exact source symbols.** `engine/tick.ts#runTick:80`, `#CANONICAL_SYSTEM_ORDER:26`; `engine/ledger.ts#postLedgerEntry:132`; `engine/scoring.ts#scoreFarmRun:813`, `#computeDetailedNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `engine/state/invariants.ts#assertStateInvariants:89`; `engine/scheduler/index.ts#runScheduler:369`, `:1674`; `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:525`, `#rotationPathogenPressure:567`; `engine/yield.ts#continuousCornYieldFactor:295`; `engine/observe.ts#buildObservation:1669`; `runner/dispatcher.ts#invokeTool:798`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled: Pass at source level with CE-03/CE-06 observability caveats. Repeatable+economical: not verifiable — no second-season fixed-seed run and no persona P/L were produced; guard paths are source-verified to reject safely, but runtime recovery was not probed. Economic verdict remains **Not verifiable** and must not be inferred from the generic scripted reference.
