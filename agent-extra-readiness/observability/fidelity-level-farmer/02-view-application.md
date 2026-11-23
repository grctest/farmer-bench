# Stage 2 — View application

## Question

Where are `applyObservability` and `applyAgentObservability` actually called, and which observation slices does each level rewrite?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` says `src/farmbench/runner/observability.ts#applyObservability` applies partial-observability levels at the prompt boundary and "changes what the model sees, never canonical state." `lat.md/runner-internals.md#Session snapshots and perturbation` and `#Replay timelines and perturbation` separate the observation projection from the *name* perturbation (`applyPromptPerturbation`, `translatePerturbedCall`), which is a different mechanism. `lat.md/tools.md#Observations` lists the slices a compact view exposes.

## Live caller chains (verified by grep/read, not inferred)

- `src/farmbench/providers/prompt.ts#buildDayPrompt:216` → `applyObservability` on the prompt body only. This is the prompt-boundary path the docs describe.
- `src/farmbench/runner/dispatcher.ts#invokeTool:852` → `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:41-69`:
  - line 48–54: for every read tool **except** `get_observation`, calls `applyAgentObservability(data, {level, seed, currentDay: clock.day, currentYearIndex: clock.yearIndex})`;
  - line 56–68: for `get_observation`, attaches the current-day transcript and calls `applyObservability`.
  - line 853 `boundToolResultData`, then lines 854–859 place the projected value into `ToolEnvelope.data`, which is also stored in the idempotency cache at line 867.
- `applyAgentObservability` has exactly one production caller (`dispatcher-transcript.ts:49`) — it is **not** an unwired helper. `observabilityReportKey` (`observability.ts#observabilityReportKey:258-260`) by contrast has **no** caller in `src/` or `scripts/` (grep), only a test reference: finding F8.

## Exact rewrites per level (from source)

| Level | `applyObservability` (main observation) | `applyAgentObservability` (other read payloads) |
|---|---|---|
| `full` | returns input unchanged (`observability.ts:177`) | returns input unchanged (`:330`) |
| `noisy` | `fields`: `soilWaterMm ×(1±8%)`, `soilTemperatureC ±1`, `gddAccrued ×(1±3%)`; `herds`: `healthPct ±3`, `feedReserveKg ×(1±5%)`; adds an ambiguous alert ~50% of ticks; adds `observability` notes (`:182-196`) | numbers named in `NOISY_NUMERIC_KEYS:297-304` are scaled; adds `observability` metadata at root (`:383-403`) |
| `delayed` | `notices` filtered to `day < runDay`; `activity.postings` and `activity.events` emptied; `alerts` filtered to `expiresAtTick <= tick`; adds notes (`:198-222`) | keys in `CURRENT_DAY_KEYS:263-269` go through `withoutCurrentDay` (`:379-381`), which filters on `day === currentDay` (`:427-442`); adds notes |
| `missing` | `withoutRecord` drops ~20% of `fields`, `herds`, `workOrders`, `notices`; rewrites `workOrderIds`, `workOrderCount`, `noticeCount`; adds notes (`:224-254`) | arrays named in `MISSING_RECORD_KEYS:271-295` are thinned ~20% by `unitDraw` (`:357-362`); adds notes |

## What works

- The two projection functions are genuinely live at both the prompt and tool-envelope boundaries; there is no dead published helper among the two named in the prompt.
- `buildObservation` is fidelity-free. The `--seed 1` probe confirmed all transforms leave canonical state and the raw observation object unchanged (purity probe §B).
- `noisy` never changes ids or counts: probe showed `field ids unchanged=true`, `herd ids unchanged=true`, all counts equal to raw.

## What is broken or missing

- `delayed` in `applyAgentObservability` uses an **equality** test (`day === currentDay`) rather than `day >= currentDay`, and its `postings`/`events` keys hold records with `tick`/`phase` but no `day` — both leak (stage 5, finding F2).
- `missing` in `applyObservability` rewrites `workOrderCount` and `noticeCount` but not `fieldCount` — stage 6, finding F3.
- The projection is applied to `ToolEnvelope.data`, not solely to rendered prompt text (stage 4, finding F6).

## Fix

See the per-defect fixes in [findings-and-fixes.md](findings-and-fixes.md). In particular, unify the day/tick comparison in `withoutCurrentDay` and recompute every declared count from the filtered array in a single helper.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:206-233`, `src/farmbench/runner/dispatcher-transcript.ts:41-69`, `src/farmbench/runner/dispatcher.ts:845-868`, `src/farmbench/runner/observability.ts#applyObservability:172-255` / `#applyAgentObservability:322-405` / `#CURRENT_DAY_KEYS:263-269` / `#MISSING_RECORD_KEYS:271-295` / `#NOISY_NUMERIC_KEYS:297-304` / `#isCurrentDayRecord:427-442`; `--seed 1` probe §B and grep of all `applyObservability`/`applyAgentObservability`/`observabilityReportKey` references.
