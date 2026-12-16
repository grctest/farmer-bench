# Findings and fixes — Night passes

Verdict **READY-WITH-GAPS**: the Night runner is correctly wired and five rule kinds mutate
state, but one public kind is advisory-only and the advisory seam conflates two causes.

## F1 [Medium] `security` rule kind can never mutate state

- **Where:** `AUTOMATION_RULE_KINDS` includes `security` (`src/farmbench/engine/state/advanced-systems-state.ts:371-378`); the bound asset `security_camera` is declared `notice_only` in `AUTOMATION_ASSET_EFFECTS` (`src/farmbench/engine/automation-assets.ts:719`) and `applyAutomationEffect` returns the same state with an `AUTOMATION_SECURITY_MONITORED` note (`src/farmbench/engine/automation-effects.ts:1024-1034`). Executed via `src/farmbench/engine/automation.ts#runNightAutomations` (:757-800).
- **Why:** the rule is a published, settable "standing Night rule" that cannot change a decision or state; the prompt's advisory-only criterion makes it a finding.
- **Fix:** implement a real effect (reduce theft probability while powered/serviced) or remove `security` from the kind list and document the camera as passive. Update `lat.md/scheduler.md#Standing night automations`.
- **Evidence:** source-verified.

## F2 [Low] `no_execution_seam` conflates "no asset" with "ambiguous binding"

- **Where:** `automation.ts:738-756`.
- **Why:** the execution record's `reason` is identical; only the prose notice differs, so an agent cannot act on it.
- **Fix:** split into `no_matching_asset` / `ambiguous_asset_binding` with `matchingAssetIds`.
- **Evidence:** source-verified.

## F3 [Low] Rule order is storage order

- **Where:** `automation.ts:552-556` iterates `state.automation.rules`.
- **Why:** deterministic for replay but not a documented canonical order; a shared worn asset is consumed by whichever rule is stored first.
- **Fix:** sort by `(kind, id)` or document insertion order as the contract.
- **Evidence:** source-verified.

## F4 [Low] Skipped duplicate-asset rules leave no record

- **Where:** `automation.ts:557-576` (`wornAssets` guard).
- **Why:** a rule bound to an already-worn asset produces neither an execution record nor a notice.
- **Fix:** push `{ applied: false, reason: 'asset_already_worn' }`.
- **Evidence:** source-verified.

## F5 [Low] Night pass order is implicit

- **Where:** `scheduler/index.ts:2310-2430` + `:738,1837`.
- **Why:** no named list or test pins the order of automation passes versus carry-over/resume/dispatch.
- **Fix:** extract a named ordered array and assert it.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `runNightAutomations` runs its five fixed passes before the rule loop (automation.ts:547-551).
- **source-verified** the Night runner is invoked once per day at the Night boundary from the canonical `scheduler` system (scheduler/index.ts:2310-2317; tick.ts:26-43).
- **source-verified** five rule kinds dispatch to real state writers via `applyAutomationEffect` (automation-effects.ts:1002-1048).
- **source-verified** executions become persisted `AUTOMATION_EXECUTED` notices (scheduler/index.ts:2318-2345).
