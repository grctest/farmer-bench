# Verification — `beet_defoliator_lifter` audit

## Contract coverage

| Prompt requirement | Status |
|---|---|
| Read `plan-prompt/equipment-30-beet-defoliator-lifter.md` in full | Done (95 lines) |
| Read all non-test `lat.md/*.md` + root `README.md` + `CHANGELOG.md`; current map from agent-readiness / remediation-state / code-quality-improvements / tool-catalog / tool-plumbing / tools / navigation | Done; `lat.md/tests/**` and `lat.md/.cache/**` excluded; `plans/` and `deferred/` not used for status |
| SOURCE-FIRST: findings formed from current `src/` before prior audits | Done; prior audit folders not consulted for status |
| Persona recorded (seed / ruleset / opening / horizon) | seed `3`, `standard`, day-1 opening, 365-day horizon |
| No `bun test`, full check chain, live providers, or dispatcher probes | Honoured — runtime marked **not re-probed** |
| Every material claim labelled | `source-verified` throughout; no `runtime-probed` claim |
| All 7 gates applied per stage | Yes — see gate summary below |
| Trace TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine → scheduler/Night → observation → ledger/scoring → invariants | Present in each stage doc |
| Duplicate registrations / callers / rollback / caller economics / units / id uniqueness / phase-horizon / tick persistence checked | Present in each stage doc |
| One overall verdict + separate technical and economic results | Partially functional / Partially functional / Not verifiable |
| Findings ranked with exact fix + positive and negative regression | 13 findings in `findings-and-fixes.md` |
| Deliverables only in `entity-readiness/equipment/beet-defoliator-lifter/` | Yes |
| No source/tests/catalog/config/`lat.md/`, no sibling folders touched | Yes |

## Evidence-label ledger

| Label | Used for | Count of material claims |
|---|---|---|
| `source-verified` | current `src/` reads with file:line symbols | all claims in stage docs and findings |
| `committed-artifact` | referenced but **not** used as proof (whole-farm reference baseline) | 0 used as proof |
| `runtime-probed` | dispatcher / seed run | 0 — explicitly not authorized |
| `historical` | prior audit reports | 0 — not used for status |

## Seven-gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable + recoverable | Settled + durable | Repeatable + economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | Pass | Pass | Pass | Partial (`BDL-004`) | n/a | Pass | n/a |
| 2 Acquisition | Pass | Partial (`BDL-002`) | Pass | Partial (`BDL-013`) | Pass | Pass | Not verifiable |
| 3 Work enabled | Pass | Partial (`BDL-006`) | Pass | Fail (`BDL-001`, `BDL-004`) | Pass | Pass | Partial (`BDL-009`) |
| 4 Field conditions | Pass | Pass | Pass | Partial (`BDL-004`) | Partial (`BDL-007`) | Pass | Not verifiable |
| 5 Calibration | Pass | Pass | Pass | Partial (`BDL-010`) | Partial (`BDL-010`) | Pass | Not verifiable |
| 6 Operation/buffers | Pass | Pass | Pass | Fail (`BDL-003`, `BDL-005`) | Partial (`BDL-007`) | Pass | Not verifiable |
| 7 Wear/service | Pass | Pass | Pass | Fail (`BDL-005`) | Pass | Pass | Partial (`BDL-008`) |
| 8 Repair | Pass | Pass | Pass | Partial (`BDL-011`) | Pass | Pass | Not verifiable |
| 9 Lay-up/cold | Pass | Partial (`BDL-006`) | Pass | Fail (`BDL-005`, `BDL-006`) | Pass | Pass | Not verifiable |
| 10 Crop/co-op | Pass | Partial (`BDL-002`) | Pass | Fail (`BDL-002`, `BDL-003`) | Partial (`BDL-007`) | Pass | Not verifiable |
| 11 Resale/NAV | Pass | Pass | Pass | Pass | Pass | Pass | Not verifiable |
| 12 Failure modes | Pass | Pass | Pass | Partial (5 guards) | Pass | Pass | Not verifiable |
| 13 Profit/repeat | n/a | n/a | n/a | Partial | n/a | Structurally pass | **Not verifiable** |

## Trace spine (canonical call chain, all source-verified)

1. `tools/registry.ts#TOOL_REGISTRY:380-429` → `#providerVisibleTools:520-522` → `#exportToolSchemas:586-614` → `#availableToolsForState:498-517`.
2. `runner/dispatcher.ts#invokeTool:798-869` → `#invokeToolCore:881-...` (budget, phase, bankruptcy, idempotency `idempotencyKey:774-792`, three-strike lock) → `runner/tool-validation.ts#validateToolArgs:39-71` → `tools/registry-types.ts#normalizeToolArgKeys` applied at `dispatcher.ts:1387`.
3. Machinery handlers: `tools/registry/machinery.ts#machineryToolEntries:180` (`buy_machine:306`, `sell_machine:508`, `lease_machine:681`), `machinery-repair.ts#repairToolEntries:29`, `machinery-configure.ts#configureMachineToolEntry`, `machinery-logistics.ts#calibrateToolEntry:44 / #refuelToolEntry:185 / #layUpToolEntry:704`, `machinery-auction.ts#auctionToolEntries`.
4. Engine mutations: `equipment-acquisition.ts#buyMachine:17 / #sellMachine:47 / #leaseMachineCostCents:71`; `machinery.ts#applyMachineWear:175 / #breakdownHazard:201 / #machineWorkRateFactor:214 / #repairMachine:244 / #resaleValueAtCondition:266 / #auctionRealisedGrossCents:1195 / #coldStartFailureRisk:998 / #machineColdExposureLossPct:1011`; `machinery-system.ts#createMachinerySystem:144 / #runScheduledMaintenance:1139 / #applyMachineLayUp:990 / #applyCalibrationConsequences:620`.
5. Scheduler/Night: `engine/scheduler/index.ts#runScheduler` (capability verdict `:703,994`, rate `:598-602`, traffic `:549-565`, fuel posting `#postWorkOrderCosts:1212`) → `engine/tick.ts#runTick` → `engine/agronomy.ts:1363-1366` (night stored-quality aging) → `machinery-system.ts:301-314` (night maintenance/lay-up/cold exposure).
6. Observation/alert: `engine/observe.ts#buildObservation` → `engine/observe-views.ts` / `engine/observe-alerts.ts` (enabling tools at `:1499+`).
7. Ledger/NAV/scoring/invariants: `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun:461-462`, `engine/state/invariants.ts:699,795,842,896-904,967`.

## Explicitly not run / not claimed

- No dispatcher probe, fixed-seed `createRun`→`createSession`→`invokeTool` call, `bun test`, `lat check`, `bun run check`, `bun run reference:year`, or live provider call.
- No runtime success, profitability, or terminal-state claim for the beet set on any seed.
- No modification to `src/`, `tests/`, catalogs, configuration, `lat.md/`, or sibling `entity-readiness/` folders.
- Prior audits did not establish current status; they were not read for this audit.
