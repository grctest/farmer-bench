# Stage 2 — Power availability

## Question

Does `powerAvailable` gate real operations or only emit a status notice?

## Source trace

- `powerAvailable` (`src/farmbench/engine/power-system.ts:268`) returns `true`
  when the power seam is absent or `gridUp`; otherwise it requires a usable
  generator covering `installedAutomationLoadKw`.
- Live callers with real consequences:
  - `src/farmbench/engine/farm-security.ts:218` — `installSecurityControl`
    refuses a power-requiring control with `POWER_UNAVAILABLE`.
  - `src/farmbench/engine/automation.ts:595,656,798,854` — the Night automation
    pass skips a rule (`reason: 'power_unavailable'`) and posts a notice.
  - `src/farmbench/engine/automation-assets.ts:306,359` — powered-state
    projection for asset execution.
  - `src/farmbench/engine/diversified-enterprises.ts:1348,1495` — energy
    enterprise checks.
  - `src/farmbench/engine/herd-health-programme.ts:368`.
  - `src/farmbench/engine/farm-security.ts:467,526,613,621` — security status
    and patrol/alarm gating.

## Probe (`--seed 1`, day 1 morning, no generator)

1. `report_grid_outage {days: 2}` → `code: OK`,
   `data.powerAvailable: false`.
2. `install_security_control {siteId: 'yard', controlId: 'lighting'}` →
   `code: PRECONDITION_FAILED`, `data.reason: POWER_UNAVAILABLE`,
   `data.enablingTool: refuel_generator`.
3. `get_power_status` → `available: false`.

## What works

- `powerAvailable` is not notice-only: it refuses a paid tool invocation
  (`POWER_UNAVAILABLE`) and suppresses Night automation rules.
- The gate is exposed in `get_power_status.available`, the `report_grid_outage`
  response (`powerAvailable`) and `observation.infrastructure.power`
  (`pausedAutomation`, `criticalLoads[].powered`).

## What is broken or missing for an agent

- With no automation assets installed, the installed load is 0 and
  `powerAvailable` is `true` during an outage **only if a generator is usable**
  — on a farm with no generator the probe above shows `available: false`
  anyway. That is coherent, but the agent must install a generator/transfer
  switch before an outage is survivable. No defect.
- The single "availabilityFactor" `powerLens` only toggles a stored field; it
  never calls a gated tool (see Stage 8).
- No `enablingTool` is attached to the generic `available: false` in
  `get_power_status`; an agent must infer the remedy from the low-reserve alert
  or `report_grid_outage`. Low severity.

## Fix

- Optional: add `enablingTool: 'refuel_generator'` to `get_power_status` when
  `!powerAvailable` so the readout mirrors the refusal payload.

## Evidence class

`runtime-probed` (`outageNoGenerator`) plus `source-verified` caller chain
above.
