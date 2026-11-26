# Stage 13 — Profit, invariants and repeatability

**Gate result: Not verifiable** (source-only). The state seams that would carry a second season exist, but no weeder-specific fixed-seed counterfactual or dispatcher replay was authorized or run, so neither entity profitability nor a terminal-state run can be claimed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fixed persona recorded | Seed `3`, `standard` ruleset, canonical opening, 365-day/1460-tick horizon (chosen for this audit; **not** a runtime result) | SV (audit choice) |
| Published reference profit is not weeder evidence | `README.md:3-5` and `lat.md/validity-evidence.md` report seed 3 profitable (+431,722¢ in root README; other waves quote different regenerated figures) and seeds 1–2 unprofitable; the scripted driver is a crop/layer regression driver, not a general agent evaluation or a weeder lifecycle. | CA |
| Weeder costs are individually source-wired | Purchase 900000¢ / used 472500¢ / lease 20250¢×12 (`equipment.json:572-597`; `tools/registry/machinery.ts:352-355, 705-823`); diesel 120+15¢/L with bulk tiers (`fuel-pricing.ts:4-42`); attach/travel (`machinery.ts:431-436`); weeder pass 800¢/acre (`application-constraints.ts:1215-1238`; `agronomy.ts:1369-1385`); service `2% + 12000¢` (`machinery.ts:165-172`); repair (`machinery.ts#repairQuoteCents`); lay-up 8500¢ (`machinery-system.ts:968`); relist 7500¢ and 3%+15000¢ auction (`machinery.ts:1107-1115`). | SV |
| Weed/resistance state actually changed by the loop | `field.weedSeedbank` reduced/increased by `applyFieldOperationCompletion` and `advanceWeedSeedbank`; resistance derives solely from spray work orders (`agronomy.ts:265-295`) → MW-25-13. No weeder lens in `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts` contains no `mechanical_weeder`/`weeder` entry) → MW-25-16. | SV |
| Second-season persistence seams exist | Carry-over uses absolute run days (`core/calendar.ts#absoluteRunDay`; `scheduler/carry-over.ts`); lay-up/service/odometer are keyed by year index (`machinery-system.ts:1002-1038, 1098-1117`); `assertStateInvariants` runs on every tick and persisted read. **But** `laidUp` is never cleared (MW-25-03), so "persistence" includes a stuck flag. | SV |
| Guard paths fail safely in source | Stage 12 matrix; no cash mint from sale/auction paths once, but the free calibration branch mints NAV (MW-25-01) and fuel cash is double-posted (MW-25-04). | SV |
| Terminal state / NAV | `scoreFarmRun` machinery bucket and forced-liquidation haircut (`scoring.ts:461-464, 656-678`); `terminalSettlementPayout` only on forced basis (`lat.md/scoring.md`). No weeder-specific terminal run was replayed. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | Full weeder tool chain: `buy_machine`/`lease_machine`, `configure_machine`, `refuel`, `start_work_order`/`activate_work_order`, `get_machinery_status`, `schedule_maintenance`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `sell_machine`/auction trio, `scout_field`/`get_field_status`. |
| Registration / availability predicate | All single-registered in `TOOL_REGISTRY` (`registry.ts:113-193`); phase-gated by `availableToolsForState` (498-517) and provider schemas by `exportToolSchemas` (586-644). |
| Handler | Handlers in `tools/registry/machinery*.ts`, `tools/registry/scheduler.ts`, `tools/registry-work-order*.ts`, `tools/registry/observability.ts`; no probe invocation performed. |
| Engine mutation | Asset, condition, fuel, work orders, field weed state, ledger, scheduled rows as traced in stages 2–12. |
| Scheduler / Night caller | `runTick` (`engine/tick.ts#runTick`) with `CANONICAL_SYSTEM_ORDER` (26-43); `createSchedulerSystem`, `createMachinerySystem`, `createAgronomySystem` run on live ticks. |
| Persisted state / invariants | SQLite snapshots via `persistence/snapshot-storage.ts#writeSnapshotImpl`; `assertStateInvariants` at tick/commit boundaries; canonical hashing in `engine/facade.ts#stateHash`. |
| Observation / alert | `buildObservation` plus `observe-alerts.ts`; gaps MW-25-05, MW-25-09. |
| Ledger / NAV settlement | `postLedgerEntry`/`applyEffects`; `scoreFarmRun`; issues MW-25-01, MW-25-04, MW-25-11. |
| Source symbols | `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/scoring.ts#scoreFarmRun`; `runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`; `runner/scenario-library.ts#runLensCounterfactual`; `state/invariants.ts#assertStateInvariants`. |

## Gate assessment

- **Repeatable and economical** — **Not verifiable** from source alone. A source audit can identify the missing weeder lens and the two economic defects; it cannot demonstrate that a fixed-seed 365-day run reaches terminal state with the weeder profitable.
- **Technical support** — partial (wiring present, defects listed).
- **Economic viability** — unproven; published reference profitability belongs to a different driver and cannot be attributed to this implement.

**Evidence class: source-verified for wiring; committed-artifact for published reference figures; no runtime-probed evidence.**
