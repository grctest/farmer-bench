# Stage 1 — Orientation

**Stage verdict: Partially functional** (Exposed/Reachable/Executed pass; Observable is degraded by a count-only alert readout, F-60-05).

The agent must be able to read companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients, and must see alerts naming `plant_intercrop`, `graze_cover_crop` or `terminate_intercrop`.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `get_intercrop_status` is registered once, phase `*`, read-only, domain `field_work` | source-verified | `src/farmbench/tools/registry/intercropping.ts` lines 132–192 (`order: 154`) |
| `get_field_status` / `get_herd_status` are provider-visible reads in every phase | source-verified | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (herd status projects `feedReserveKg`, `feedReserveValueCents`, value/quality at lines 319–386, 437–456, 571) |
| Registry assembly has no duplicate name | source-verified | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` throws on duplicate during construction; `intercroppingToolEntries` imported once at line 63 and spread at line 160 |
| Status handler returns companion id, planted year/day, age, forage, N credit, rest days, parasite load, min termination age, eligibility, quality factor | source-verified | `src/farmbench/tools/registry/intercropping.ts#get_intercrop_status` lines 142–189 |
| Alerts are published into observation | source-verified | `src/farmbench/engine/observe-views.ts` line 5053 `...intercropAlerts(state)` inside the observation alert list; `src/farmbench/engine/observe.ts#buildObservation` |
| `cover_ready` alert is actionable and names `terminate_intercrop` | source-verified | `src/farmbench/engine/observe-alerts.ts` lines 2020–2027; `salesAlertEnablingTool` lines 4618–4620; `finalizeAlert` line 4574 |
| Alerts name `get_intercrop_status`, `buy_livestock`, `terminate_intercrop` | source-verified | `src/farmbench/engine/intercropping.ts#intercropAlerts` lines 510–562; `grazeCoverCrop` refusals lines 275, 291, 305, 312 |
| Status readout reports only an alert **count** | source-verified | `src/farmbench/tools/registry/intercropping.ts` line 188 `alerts: intercropAlerts(state).length` |
| Runtime reachability of a status call | **not re-probed** | committed test `tests/unit/engine/intercropping.test.ts` lines 148–158 asserts `get_intercrop_status` returns `OK` through a dispatcher session; that is dated evidence, not a current runtime claim |

## Complete trace

- **Public tool/action and exact schema.** `get_intercrop_status` (`domain: field_work`, `action: get_intercrop_status`, `phase: '*'`, `readOnly: true`). Generated provider schema (verified by static import of `exportToolSchemas`, **not a dispatcher probe**) exposes `crop_id`, `days`, `fromDay`, `limit`, `toDay`, `yearIndex`, `zone_id`, `dry_run`; it does **not** expose a field filter (the handler does not accept one). It takes no required args. The `dry_run` key is consistent with `src/farmbench/tools/registry.ts#toolAcceptsDryRun`, which admits preview for the `field_work` domain; it is not a defect.
- **Registration and availability predicate.** One entry at order 154. `isReadTool` is true (name starts `get_`), so `TOOLS_BY_PHASE` places it in all five phases; `availableToolsForState` keeps it because it has no `available`/`prerequisite` gate and `isAgentAdmitted` is true (`placeholder !== true`).
- **Handler.** `invoke: (state) => ({ state, code: 'OK', data: { fields: …, alerts: count } })` — read-only, returns the same state object.
- **Engine mutation.** None. All values are derived from persisted `field.intercrop`, `field.forageKgHa`, `field.coverGrazingPaddock`, and `state.clock`.
- **Scheduler/Night caller.** None; the status is a pure projection. Night writes the underlying truth via the normal field/leivestock tick chain (`lat.md/simulation.md`, `lat.md/scheduler.md`), not through this tool.
- **Persisted state and invariants.** `IntercropState` lives on `FieldState` (`src/farmbench/engine/state/field-state.ts` lines 225–235). `assertStateInvariants` routes to `assertExtraStateInvariants`, which checks a valid `companionId`, `plantedDay` 1..365, `grazing.length <= MAX_GRAZING_RECORDS` (8), and each grazing day 1..365 with nonnegative forage (`src/farmbench/engine/state/invariants-extra.ts` lines 548–565). No duplicate grazing-id invariant.
- **Observation/alert.** `intercropAlerts` produces `intercrop:<field>` (severity low, enabling `terminate_intercrop`), `intercrop:graze_floor:<field>` (enabling `get_intercrop_status`) and `intercrop:no_herd:<field>` (enabling `buy_livestock`). `fieldDecisionProjection` adds `field:<id>:cover_ready` with `requires`/`enablingTool` = `terminate_intercrop`. `noticeEnablingTool`/`salesAlertEnablingTool` resolves that id to a live registered name through `finalizeAlert`.
- **Ledger/NAV settlement.** None on a read.
- **Exact source symbols.** `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `#get_intercrop_status`; `src/farmbench/engine/intercropping.ts#intercropAlerts`, `#coverTerminationReady`, `#intercropFactor`, `#MIN_COVER_FORAGE_KG_HA`; `src/farmbench/engine/observe-views.ts` line 5053; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#salesAlertEnablingTool`, `#finalizeAlert`.
- **Evidence class.** source-verified throughout; dispatcher behavior is explicitly **not re-probed**.

## Gate assessment

- **Exposed** — pass (one entry, correct phase/domain, provider-visible).
- **Reachable** — pass (`*` phase, no prerequisites, opening field exists).
- **Executed** — pass (read handler returns `OK`).
- **Effective** — pass for state reads; partial for alerts (the status tool exposes only `alerts: <count>`, so an agent cannot see which alert fired or its enabling tool from this tool alone; the full alert rows are available in `buildObservation`).
- **Observable and recoverable** — partial (F-60-05). The enabling tools named by alerts are all live registrations.
- **Settled and durable** — pass (read-only).
- **Repeatable and economical** — pass (idempotent read).

## Findings raised here

- **F-60-05 (Low)** — count-only alert readout. See [findings-and-fixes.md](findings-and-fixes.md).
- **F-60-06 (Low)** — generated intercrop schemas carry unrelated keys from description-word matching. See [findings-and-fixes.md](findings-and-fixes.md).
