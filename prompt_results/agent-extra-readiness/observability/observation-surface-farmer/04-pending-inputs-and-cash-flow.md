# Stage 4 — Pending inputs and cash flow

**Status: PARTIAL.** Both surfaces exist; pending inputs lack an enabling tool.
*Evidence: source-verified.*

`Observation.pendingInputs` entries are `{productId, quantity, dueDay, dueYearIndex}`
(`observe.ts:1805-1810`) with no `enablingTool`; `buildObservationContext` builds them
from `state.scheduled` in `observe-views.ts`, while `v6ObservationViews` publishes a
separate pending-inputs view **with** `enablingTool:'schedule_delivery'` — the two
surfaces disagree. `Observation.cashFlow` (`observe.ts:1797-1803`, populated 2558) does
carry a 14-day payable/runway view. `lat.md/tools.md#Observations` promises both.
(committed-artifact + source-verified.)

Fix: add `enablingTool:'schedule_delivery'` (resolved via
`validateRegisteredToolReference`) to each main `pendingInputs` entry in
`observe-views.ts`, keeping the field optional for compatibility.
