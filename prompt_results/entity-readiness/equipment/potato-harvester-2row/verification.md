# Verification — `potato_harvester_2row` audit

## Contract coverage

| Prompt requirement | Coverage |
|---|---|
| Read `plan-prompt/equipment-29-potato-harvester-2row.md` in full | Yes (95 lines) |
| Read all non-test `lat.md/*.md` (exclude `tests/**`, `.cache/**`) + root `README.md` + `CHANGELOG.md` | Yes; `lat search` returned no results (no LLM key), so `lat locate`/direct reads were used as permitted. Current map files `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` were read. `plans/`, `deferred/`, `agent-readiness*/`, `sales/`, `environmental/` were not used to establish status. |
| Persona recorded (seed, ruleset, opening, horizon) | Yes — seed `17`, `standard`, canonical opening day 1, 365 days / 1460 ticks, second season considered |
| Source-first | Yes — findings derived from current `src/`; prior audits read only after source analysis and only for context |
| No `bun test`, full check chain, live providers, dispatcher probes | Honored; runtime **not re-probed** |
| Seven gates applied to every stage | Yes — see gate summary |
| Full trace (registry → availability → validation → handler → engine → scheduler/Night → observation → ledger/scoring → invariants) | Yes — in every stage doc |
| Callers / rollback / duplicate registrations / schema parity / caller economics / units / ID uniqueness / phase-horizon / tick persistence | Yes — in stage "callers" trace lines and findings |
| One overall verdict + separate technical/economic results | Yes — README |
| Findings ranked with exact fix + positive/negative regression | Yes — 14 findings |
| Deliverables only to `entity-readiness/equipment/potato-harvester-2row/` | Yes — README, 13 stage docs, findings, verification |

## Evidence-label ledger

| Label | Used for |
|---|---|
| `source-verified` | All current-state claims about catalog literals, registry entries, schemas, handlers, engine helpers, scheduler/Night callers, observation, ledger/scoring and invariants, with `file:line` symbols |
| `committed-artifact` | Published whole-farm reference (`docs/reference/scripted-year-baseline.json`) referenced only to state it is not a harvester-only margin |
| `runtime-probed` | **None** — no dispatcher probe, seed run, or live provider was executed |
| `historical` | Prior audit families noted as historical context only; no finding's status is taken from them |

Source-derived arithmetic used: day 1 + 35-day lead = day 36, before the Aug 15 potato lift window (lead is workable if ordered early); 3,570,000 × 58/100 = 2,070,600¢ used-unit resale mint; `machineWorkRateFactor(58)` ∈ (0.8, 0.9) and `breakdownHazard` at condition 58/hours 2000 > at new condition 100/hours 0; catalog 6 m × 6 kph default plan vs advertised 1.8 m / 2 ac/h.

## Seven-gate summary

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | Single `potato_harvester_2row` entry, `harvest` in `EQUIPMENT_OPERATIONS`, all machinery tools provider-visible with no placeholder/shadow registration; duplicate-name assertion in `registry.ts:432-441`. Schema drift: `PH2-014`. |
| Reachable | Partial | Lead/grounded/delivered gates work; crop-scope fallback (`PH2-001`), 2 ac/h rate (`PH2-002`), laid-up hitching (`PH2-003`), partial-field refusal (`PH2-011`). |
| Executed | Partial | Dispatcher validation/normalization/idempotency live; work orders bind or queue; scheduler and night systems run; stone downtime no-op (`PH2-005`), yard skill bypass (`PH2-008`). |
| Effective | Partial | Wear, fuel, cure grading, stone dockage, resale/auction and settlement consume persisted state; crop scope, catalog rate, storage gate and custom hire-out are ineffective (`PH2-001/002/006/009`). |
| Observable and recoverable | Partial | Alerts, enabling tools and status exist; cold-start inversion (`PH2-004`), no cure grade risk (`PH2-010`), no un-lay-up (`PH2-003`), full-store signal absent (`PH2-006`). |
| Settled and durable | Pass | Balanced ledger, once-only postings, NAV counts asset or proceeds, `assertStateInvariants` each tick; used-unit NAV basis drift (`PH2-013`) is localized. |
| Repeatable and economical | Partial / Not verifiable | Seams persist across ticks and a second season; no runtime season was executed; defects above distort any hand-derived P&L. |

## Trace spine (exact symbols)

1. `catalog/equipment.ts#parseEquipmentCatalog:164` → `catalog/data/equipment.json#machines[id=potato_harvester_2row]`
2. `tools/registry.ts#TOOL_REGISTRY:380` → `#providerVisibleTools:520` → `#availableToolsForState:498` → `#exportToolSchemas:586`
3. `runner/tool-validation.ts#validateToolArgs:39` → `tools/registry-types.ts#normalizeToolArgKeys:276` → `runner/dispatcher.ts#invokeTool:1169,1385,774`
4. `tools/registry/machinery.ts#buy_machine:309`, `#lease_machine:683`, `#sell_machine:511`, `#machineryToolEntries:180`
5. `tools/registry-work-order-harvest.ts#createHarvestWorkOrder:32` → `tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1453` → `tools/registry-work-order-activation.ts#activateOperationWorkOrder:60` → `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68`
6. `engine/scheduler/index.ts#createSchedulerSystem:...` (`runScheduler` progress `:587-620`, settlement `:1611-1692`)
7. `engine/machinery-system.ts#createMachinerySystem:144` (wear/breakdown `:159-260`, calibration `:297-298`, maintenance `:301-303`, lay-up/cold `:305-309`, `#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#runScheduledMaintenance:1139`)
8. `engine/crop-completion.ts#applyCropWorkOrderCompletion:...` (stone `:915-949`, rock `:1003-1019`, lot `:1138-1184`, bills `:1305-1347`) → `engine/crop-quality.ts#potatoCureOutcome:89`, `#harvestQualityOverlay:376`, `#advanceStoredCropQuality:465`
9. `engine/observe.ts#buildObservation`, `engine/observe-views.ts`, `engine/observe-alerts.ts:921-945`
10. `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun:461-462,549,571`, `engine/state/invariants.ts#assertStateInvariants:...` via `engine/tick.ts#runTick:102-104`

## Explicitly not run

- `bun test`, `bun run check`, any gate/check script, `reference:check`, golden regeneration.
- Any dispatcher probe / `createRun` → `createSession` → `invokeTool` fixed-seed run.
- Any live model provider, web search, or network call.
- No source, test, catalog, config, `lat.md/`, or sibling folder was modified.

Because runtime was not re-probed, no claim in these documents asserts that a dispatcher path succeeded. A source-only audit can establish a dead branch, a unit mismatch, or an impossible guard, but not runtime success.
