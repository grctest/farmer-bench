# Verification — pull-type sprayer (60 ft) audit

## Method and scope

- **Read set:** all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current implementation map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used to establish status.
- **Source-first order:** findings were formed from current `src/` before consulting prior audits; no prior audit folder was read for status. `lat search` returned no results, so grounding used `lat locate`-equivalent direct reads.
- **Not run:** `bun test`, the full `check` chain, dispatcher probes, and live providers. Runtime behavior is explicitly **not re-probed**. No source, tests, catalogs, config or `lat.md/` were modified; no sibling audit folder was touched.
- **Persona basis:** seed **1** (fixed, recorded not executed); ruleset **standard**; opening **canonical standard opening** (`CANONICAL_OPENING_ID` / `buildOpeningState`); horizon **365 days / 1460 ticks**. No seed-1 or reference profit figure is claimed for this entity.

## Evidence labels applied

| Label | Used for |
|---|---|
| source-verified | All findings, stage matrices, traces, verdicts — derived from current `src/` file:line reads |
| committed-artifact | `docs/reference/scripted-year-baseline.json`, `README.md`/`CHANGELOG.md` dated claims — not proof of today's behavior |
| historical | `lat.md` narrative claims not re-derived in this audit |
| runtime-probed | **none** |

## Seven-gate verification summary

“Pass” means the gate is source-verified for the entity as advertised; “Partial/Fail” points to findings.

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | Pass | Pass | Pass | Pass | Pass | Pass (basis caveat SPS-60-05) | Pass | Fully functional |
| 2 Compatibility | Pass | **Fail** (SPS-60-02) | Pass | Pass (explicit attach only) | Pass | Pass | Partial | Partially functional |
| 3 Field/weather | Pass | Pass | Pass | Pass (drift priced) | Pass | Pass | Partial (SPS-60-09) | Partially functional |
| 4 Calibration | Pass | Pass | Pass | **Fail** (SPS-60-01/04) | Partial (SPS-60-11) | Pass | Partial (SPS-60-12) | Partially functional |
| 5 Capacity/buffers | Pass | Pass | Pass | **Fail** (SPS-60-03/06) | Partial (SPS-60-06) | Pass | Partial | Partially functional |
| 6 Wear/service/breakdown | Pass | Pass | Pass | **Fail** (SPS-60-01) | Pass | Pass | Partial | Partially functional |
| 7 Repair/parts | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Fully functional |
| 8 Lay-up/cold start | Pass | Pass | Pass | **Fail** (SPS-60-07/10) | Partial | Pass | Partial | Partially functional |
| 9 Crop enterprise | Pass | Pass | Pass | **Fail** (SPS-60-04) | Pass | Pass | Partial | Partially functional |
| 10 Resale/auction/NAV | Pass | Pass | Pass | **Fail** (SPS-60-05/08) | Pass | Pass | Partial | Partially functional |
| 11 Failure/recovery | Pass | Pass | Pass | Pass | Partial (SPS-60-02/06/09/11) | Pass | Partial | Partially functional |
| 12 Profit/repeatability | Pass | Pass | Pass | Partial | Pass | Pass | Not verifiable | Not verifiable (economic) |

## Trace-chain coverage (per prompt §4)

| Required hop | Verified source anchor | Class |
|---|---|---|
| `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` | `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#providerVisibleTools:520`, `#exportToolSchemas:586` | source-verified |
| `availableToolsForState` | `tools/registry.ts:498-516` | source-verified |
| `validateToolArgs` / `normalizeToolArgKeys` | `runner/tool-validation.ts#validateToolArgs:39`; `runner/dispatcher.ts:1156-1179,1387`; `registry-types.ts#TOOL_ARG_ALIASES:213-225`, `#normalizeToolArgKeys` | source-verified |
| `invokeTool` → handler | `runner/dispatcher.ts#invokeTool:798`, `#invokeToolCore:881` | source-verified |
| Handler → engine mutation | `tools/registry-work-orders.ts#createSprayWorkOrder:893`; `tools/registry/machinery.ts:315-504`; `engine/crop-operations.ts#applySprayWorkOrder:867`; `engine/equipment-acquisition.ts:17` | source-verified |
| Engine → scheduler/Night | `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/machinery-system.ts:150-314`; `engine/scheduler/index.ts:598` | source-verified |
| Observation/alert | `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts:359-372,1533` | source-verified |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun:461-488,538-601,658`; `engine/facade.ts#snapshot` | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants:11,462,795,896`; `invariants-foundation.ts:302-305,769-771` | source-verified |

## Checks explicitly performed

- **Duplicate/shadow registrations:** name scan found exactly one registration each for `spray_field`, `configure_machine`, `repair_machine`, `manage_sprayer`, `calibrate_equipment`, `lay_up_machine`, `buy_machine`, `lease_machine`, `sell_machine`; `TOOL_BY_NAME` throws on duplicates (`registry.ts:432-441`). Pass.
- **Schema parity:** generated fallback schemas use `additionalProperties: true` and merge `COMMON_TOOL_ARG_KEYS` including `machine_id`/`machineId` (`input-schema-fallbacks.ts:404-436,774`), so handler aliases are admitted before `normalizeToolArgKeys`. Pass for the sprayer tools.
- **Caller-controlled economics:** spray rate/water-volume are bounded by `SPRAYER_BOUNDS` (`foundation-seams.ts`, `invariants-foundation.ts:769-771`); auction/lease/repair quotes are engine-derived (`machinery.ts#auctionRealisedGrossCents:1195`, `#repairQuoteCents:585`, `registry/machinery.ts:721-725`). Pass.
- **Units/integers:** money is integer cents (`core/money.ts`), inventory and lot quantities safe-integer guarded (`invariants.ts:896-902`); `machineFuelBurnL` rounds to 0.01 L (`machinery.ts:989-994`).
- **ID uniqueness:** `parseEquipmentCatalog` rejects duplicate machine IDs (`equipment.ts:172-174`); invariants check machineId uniqueness (`invariants.ts:795`). Pass.
- **Phase/horizon:** machinery tools are `M/A/E`; night machinery pass is non-interactive; horizon enforced in `dispatcher.ts:1195-1219` and `core/calendar.ts`. Pass.
- **Tick persistence:** condition, calibrationDays, lay-up and residue are state fields committed through snapshots (`facade.ts#snapshot`, `persistence/snapshot-storage.ts#writeSnapshotImpl`). Structurally pass; behavior not runtime-probed.
- **Rollback/double-charge:** `buyMachine`/`sellMachine` use `cashAlreadyPosted` so cash posts once; `applyEffects` ledger postings are balanced; dispatcher batch uses `session-snapshot.ts#restoreSessionMutable`. Pass.

## Overall verdicts

- **Overall: Partially functional.** The catalog identity, acquisition, registration, chemical inventory, label blocks, pollinator notice, core spray-to-crop effect, repair, auction, NAV and invariants are wired and settle real state. The advertised tractor+75 hp binding, boom/capacity, sprayer wear/calibration subject, over-application-to-crop path, water buffer, cold-start/lay-up applicability and lease return are not.
- **Technical support: Partially functional** — a real spray job mutates crop/chemical/compliance/cash state, but several sprayer-specific mechanics are dead or misapplied (SPS-60-01, 02, 03, 04, 07, 08).
- **Economic viability: Not verifiable** — no fixed-seed 365-day dispatcher run was executed; the published reference baseline is seed-specific and entity-agnostic (committed-artifact), and SPS-60-04/05 show the cost/basis model is not yet faithful to the documented sprayer economics.

## Limits and honesty notes

- Nothing in this audit is a runtime success claim. Every “Pass” is source-derived structural verification, not an executed dispatcher path.
- Helpers with no live production caller are reported as gaps, not as working loops: `acres_per_hour` consumption (SPS-60-03), water-tank debit (SPS-60-06), lease expiry (SPS-60-08), sprayer cold-exposure (SPS-60-07), and over-application-to-crop (SPS-60-04).
- Conversely, several helpers whose comments suggest they are unwired are in fact live: `calibrationOverdue`/`sprayerOverapplyPct`/`overlapWastePct` are called every tick from `machinery-system.ts#applyCalibrationConsequences` (SPS-60-12 records only the stale comment).
- A “fully functional” stage verdict is narrow: stage 7 covers repair mechanics themselves, not whether a sprayer ever reaches a worn state (see SPS-60-01).
