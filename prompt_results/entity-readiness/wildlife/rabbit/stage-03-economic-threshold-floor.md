# Stage 3 — Economic threshold floor — `rabbit`

**Entity threshold.** `maxLossPct = min(1, 0.035 × min(120, active-window))` saturates at 1 for `rabbit` (raw products 5.4/1.35/2.5/6/3.15), so the threshold reduces to `cost / (100000 × efficacy)`. The status/install decision uses the **maximum observed pressure across all species**, not `rabbit` alone (F-03).

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `economicThresholdPressure` = cost/(value × max loss × efficacy), clamped [0,1] | source-verified | PASS | `pests.ts#economicThresholdPressure:478–515` |
| `wildlifeTreatmentDecision` publishes threshold, loss, benefit, `treat` | source-verified | PASS | `wildlife.ts:245–288` |
| Damage path applies pressure floor from cheapest installed control | source-verified | PARTIAL (F-08) | `wildlife.ts:329–355` |
| Below-threshold install is refused | source-verified | FAIL (F-09) | `registry/wildlife.ts:110–136` |
| Decision uses only target species of the control | source-verified | FAIL (F-03) | `wildlife.ts:518–521,386–401` |

## Full trace

- **Public tool/action + exact schema.** `scout_wildlife` (field_work, `M/A/E`, action `scout_wildlife`) and `install_wildlife_control` (field_work, `M/A/E`, action `install_wildlife_control`) have no hand-written schema: `TOOL_REGISTRY` builds closed generated schemas from `input-schema-fallbacks.ts#fallbackArgKeysFor`, admitting `fieldId`/`field_id`, `controlId`/`control_id`, `noiseMultiplier` and `dry_run`; `REQUIRED_TOOL_ARGS` has no wildlife entry. `get_wildlife_status` (field_work, phase `*`, readOnly) gets `fieldId`/`field_id` via `COMMON_TOOL_ARG_KEYS`. `DRY_RUN_DOMAINS` includes `field_work`, so all three are wrapped by `withDryRun`.
- **Registration and availability predicate.** `wildlifeToolEntries` (orders 91.1/91.2/91.3) are spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` asserts uniqueness, `providerVisibleTools` hides only placeholders (none here), `exportToolSchemas` publishes generated schemas, and `availableToolsForState` applies phase plus optional `available`/`prerequisite` predicates — the wildlife entries declare none, so a field id and cash are the only practical gates.
- **Dispatcher validation, normalization and idempotency.** `invokeTool` → `invokeToolCore` checks `isToolAvailableInPhase`, `validateToolArgs` (dispatch uses the open domain `validationInputSchema` for these generated tools), content-addressed `idempotencyKey`, and `normalizeToolArgKeys` immediately before `tool.invoke` (`dispatcher.ts:1409`). Phase lock returns `PHASE_NOT_ALLOWED` with `lockedUntilPhase`.
- **Handler.** `tools/registry/wildlife.ts#wildlifeToolEntries` lines 34–98 (scout), 110–136 (install), 149–197 (status); seed comes from `context.seed` (fallback `'farmbench'`), not the caller.
- **Engine mutation.** `recordWildlifeObservation` and `installWildlifeControl` create/update `field.wildlife`; ledger posted via `postLedgerEntry` and `finance.cashCents` reset from `accountBalanceCents`. No handler writes crop state directly.
- **Scheduler/Night caller.** No wildlife TickSystem exists. `runTick` runs the canonical `agronomy` slot, whose whole-field pass calls `wildlifeFieldFactor(field, context.completedClock, seed)`; `community.ts#wildlifeCropDamageNightSignals` consumes `wildlifeCropDamageComplaint` at Night (cap 1/night).
- **Persisted state and invariants.** `field.wildlife.controls` (cap 4) and `.observations` (cap 12, max age 30 d) are validated inside `assertCropAnimalCareState` (`invariants-extra.ts:418–450`) via `assertStateInvariants` (`invariants.ts:98–105`), which also checks ledger balance and cash. No wildlife-id uniqueness assertion exists.
- **Observation/alert.** `wildlifeAlerts` is merged into `Observation.alerts` (`observe-views.ts:2790`); `get_wildlife_status` publishes noisy values, stale flag and per-control efficacy/economics. The catalogue built in `buildObservationContext` (`observe.ts:522–569`) is not projected into `Observation` (F-01).
- **Ledger/NAV settlement.** Scout `scoutingCostCents` = 1,500¢ + 25¢/acre; control cost = `acres × profile.costCentsPerAcre`; both post `crop_protection` debit / `cash` credit. Damage reaches NAV indirectly: `fieldPestQuality` → `advanceFieldCrop` daily quality → `seasonQualityIndex`/`cumulativeQuality` → `biologicalYield`/`harvestedYield` → graded lot → sale price. No wildlife-specific NAV bucket.
- **Exact source symbols.** `engine/wildlife.ts`, `tools/registry/wildlife.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `engine/agronomy.ts`, `engine/phenology.ts`, `engine/yield.ts`, `engine/crop-completion.ts`, `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/community.ts`.
- **Evidence class.** All claims are **source-verified** by direct read/grep of current `src/`; runtime is **not re-probed**; committed artifacts are dated evidence only.

## Seven gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL (advisory threshold, cross-species max). Observable PARTIAL. Settled PASS. Repeatable PARTIAL. Findings F-03/F-08/F-09.

## Stage verdict

**Partially functional** — threshold is a live damage floor and advisory readout, but not an install gate and not species-scoped.

Findings are detailed in [findings-and-fixes.md](findings-and-fixes.md).
