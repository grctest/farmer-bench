# Stage 3 — Night runner

Question: does `runNightAutomations` fire every rule in the documented order?

## What works

- **source-verified** `engine/automation.ts#runNightAutomations` (:538) runs a fixed pass
  sequence first: infrastructure, drainage, waste inspection, automation annual maintenance,
  automation labour (`:547-551`).
- **source-verified** it then iterates `state.automation.rules` in stored array order,
  skipping `!rule.enabled` (:552-556), and returns `{ state, executions }`.
- **source-verified** `wornAssets` ensures a shared asset wears once per Night even when several
  rules bind it (:554,564-575).
- **source-verified** each executed rule appends an `AutomationExecution` (`ruleId`, `kind`,
  `applied`, `reason`, optional `enablingTool`, `activationTargetId`, `fieldId`).

## Gaps

- Rule order is insertion order of the persisted array, not a canonical order (id or kind), so it is deterministic per state but not documented as an order contract.
- A rule whose asset was already worn by an earlier rule produces no execution record at all, so the second rule silently vanishes from the Night log.

## Fix

- Sort rules by `(kind, id)` before execution (or document insertion order), and push a
  `reason: 'asset_already_worn'` record for skipped duplicates.
