# Stage 1 — Identity and line profile (`freezing`)

**Verdict: Fully functional.** All claims source-verified; runtime behavior not re-probed.

The line is `freezing` / `Blast freezer`: 5,600,000¢ capital, 300 kg/day, 6 labour-min/kg, 480¢/kg energy, 0.97 yield, 180-day shelf life, `frozen` grade, `produce` input (aliases `produce`, `potato`, `tomato`, `carrot`, `onion`, `cabbage`, `lettuce`, `pumpkin`, `sugar_beet`), 1,500¢/kg register price. Source: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`freezing` row, lines 106–128).

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| Exposed — one registry entry | Pass | `tools/registry/value-added-processing.ts#valueAddedToolEntries` registers `build_processing_line` (order 144.2), `process_value_added_batch` (145.2), `get_value_added_status` (146.2), `dispose_expired_finished_good` (146.3). No duplicate `name:` for these in `src/farmbench/tools/` (grep-verified). |
| Correct phase/domain | Pass | Build/process/status are `domain: 'field_work'`, phase `M/A/E` / `*` (status is `readOnly: true`, phase `*`); disposal is `domain: 'markets'`, `M/A/E`. |
| Provider-visible | Pass | No `placeholder: true`; `registry.ts#availableToolsForState` filters via `isAgentAdmitted`. |
| Schema admits arguments/aliases | Pass | `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` has `process_value_added_batch: ['packaged']`; `COMMON_TOOL_ARG_KEYS` supplies `lineId`, `lotId`/`lot_id`, `product`/`productId`; `normalizeToolArgKeys` mirrors snake→camel. |
| Bounded records | Pass | `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:288`) bounds `lines[]`; `MAX_PROCESSING_BATCHES = 24` (`:291`). |
| Profile exposed from state | Pass | `get_value_added_status` returns `data.profiles = PROCESSING_LINES` and per-line `capacityKgPerDay`, `label`, `resaleValueCents`, `resaleSettlement` (`tools/registry/value-added-processing.ts:210-242`). |

## Complete trace

- **Public tool/action**: `build_processing_line` (`kind: freezing`), `get_value_added_status` (read).
- **Registration/availability**: `valueAddedToolEntries`, `field_work`, `M/A/E`/`*`; no hidden prerequisite or `available` predicate gates these tools.
- **Handler**: `build_processing_line` → `buildProcessingLine(state, kind, state.clock)`.
- **Engine mutation / persisted state**: line appended to `state.extendedSystems.valueAdded.lines` (`ProcessingLineState{id, kind, installedYearIndex, installedDay}`) plus a `structures[]` row with `id = VAL-freezing-<year>-<day>-<n>` (`:758-809`).
- **Invariants**: `assertStateInvariants` calls `state/invariants-extra.ts#assertValueAddedState` (`invariants.ts:158`), which enforces `lines.length ≤ MAX_PROCESSING_LINES`, unique non-empty ids, and valid kinds (`:958-980`).
- **Observation/alert**: `get_value_added_status` publishes the profile; `observe-views.ts` projects prices/alerts.
- **NAV settlement**: `scoring.ts#computeNav` sums `state.structures` through `structureNavBasisCents` (`scoring.ts:790-796`); the line's structure carries `resaleValueCents = capitalCents` at condition 100.
- **Evidence class**: source-verified.

No open finding at this stage.
