# Verification — harvest-logistics-farmer (source-only)

## Method

Manual source audit only: `read`/`glob`/`grep` (plus lat tools where available). No shell, no tests, no lint/typecheck, no scripts, no providers, no runtime probe. Nothing outside `prompt_results/agent-readiness-v6/harvest-logistics-farmer/` was modified.

The prompt-named map files `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` do not exist in this tree (glob; shared drift also reported as V31-08 in the dry-down audit). Intent was reconstructed from the remaining top-level `lat.md` files plus `README.md`/`CHANGELOG.md`.

Recorded parameters for all artifacts: no run executed (no seed); ruleset single mode `realism_v1`; opening scenario `standard`; horizon 365 days.

Committed provider schemas under `docs/reference/tools/` were used as dated evidence for schema membership (`field-work-31.json` for `manage_harvest`, `storage.json` for `manage_storage`) because the minified per-tool table in source cannot be line-inspected without shell.

## Symbol reality check (prompt §4)

| Symbol | Location / note |
|---|---|
| `harvestLogisticsToolEntries` | `src/farmbench/tools/registry/harvest-logistics.ts:21` (spread `tools/registry.ts:138`) |
| `machineryToolEntries` | `src/farmbench/tools/registry/machinery.ts:628` |
| `communityToolEntries` | `src/farmbench/tools/registry/community.ts:402` |
| `fallbackArgKeysFor` | `src/farmbench/tools/input-schema-fallbacks.ts:966` |
| `assignGrainCart`, `bookCustomCrew`, `setStrawFate`, `harvestLogisticsAlerts` | `src/farmbench/engine/harvest-logistics.ts:80,117,207,227` |
| `contractorWeekQuote`, `bookContractor`, `cancellationPenaltyFromCostCents`, `reputationAdjustedContractorCapacityPct` | `src/farmbench/engine/contractor-capacity.ts:311,354,472,499` |
| `settleDueContractorBookings` | `src/farmbench/engine/coop-system.ts:963`; single live caller `src/farmbench/engine/labor-system.ts:847` |
| `capacityResourcesForState` | `src/farmbench/engine/scheduler/capacity.ts:365` |
| `createSchedulerSystem` | `src/farmbench/engine/scheduler/index.ts:2018` |
| `createMachinerySystem` | `src/farmbench/engine/machinery-system.ts:258` |
| `machineFuelBurnL`, `applyMachineWear` | `src/farmbench/engine/machinery.ts:1458,276` |
| `residueKgHaForHarvest` | `src/farmbench/engine/crop-completion.ts:513` |
| `applyCropWorkOrderCompletion` | `src/farmbench/engine/crop-completion.ts` |
| `applyFieldOperationCompletion` | `src/farmbench/engine/crop-operations.ts:1505` |
| `FieldState` | `src/farmbench/engine/state/field-state.ts:31` |
| `adjustReputation` | `src/farmbench/engine/reputation.ts:205` |
| `buildObservation` | `src/farmbench/engine/observe.ts:2965` (harvest-logistics alerts at `observe-views.ts:3413`) |
| `assertHarvestLogisticsState` | `src/farmbench/engine/state/invariants-extra.ts:1025` (called `invariants.ts:196`) |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:118` |
| `computeNav`, `scoreFarmRun` | `src/farmbench/engine/scoring.ts:782,1033` |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | `src/farmbench/tools/registry.ts:584,771,837,745` |
| `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool` | `runner/tool-validation.ts:106`, `tools/registry-types.ts:358`, `runner/dispatcher.ts:967` |

## Historical IDs re-verified

| ID | Status |
|---|---|
| V33-01 (cart starvation alert-only) | **Still open** (High) → V33-01. `harvestLogisticsAlerts` has no production caller beyond observation/status; cart capacity is caller-authored. |
| V33-02 (crew booking gates hand harvest) | **Resolved** as stated; not re-reported as open. `handHarvestCrewCovers` gates the order (`registry-work-order-harvest.ts:551-575`). Cross-year and lifecycle defects are new → V33-05. |
| V33-03 (straw fate unreachable and unconsumed) | **Half reproduced.** Unconsumed: **still open** (High) → V33-03. Unreachable: **not reproduced** — `fate` is in the committed provider schema (`docs/reference/tools/field-work-31.json:569`). |

## Gate summary

- **Exposed** ✓: `manage_harvest`, `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, `get_reputation`, `get_community` each registered once.
- **Reachable** ✓: `hire_contractor` gated by the external-labor policy (default allowed); cart/crew actions need no hidden state.
- **Executed** Partial: contractor bookings settle and run field effects at Night; cart and straw records have no production effect.
- **Effective** Partial: contractor capacity/reputation/price are real; cart starvation and straw fate change nothing.
- **Observable and recoverable** ✓ mostly: `CONTRACTOR_UNAVAILABLE` names `get_contractor_market` and a verified next week; `WINDOW_OVERLAP`, `SLOT_FULL`, `UNKNOWN_BOOKING` are specific; straw/cart gaps are silent successes.
- **Settled and durable** ✓ in source: balanced postings, notice-id once guards, booking removal, invariant caps and unique ids.
- **Repeatable and economical** Not verifiable.

## Not verified

- Any dispatcher or runtime path (no probe).
- Whether the minified per-tool table still matches the committed `docs/reference/tools/` schemas.
- Realized cash, NAV or profit for a harvest-logistics persona at any seed.
