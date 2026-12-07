# Findings and fixes — 47 deadstock-versus-cull farmer

Severity counts: Critical 0 · High 0 · Medium 2 · Low 2.

---

## F47-1 — Disposal observation names the wrong enabling tool

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/observe-views.ts` disposal slice (1075-1106, `enablingTool: 'manage_livestock'` at 1101) vs `src/farmbench/tools/registry/predation.ts` case `dispose` (98-121)
- **Why it matters:** the agent is told to use `manage_livestock` to clear a carcass deadline, but `manage_livestock` has no disposal action; disposal lives on `manage_predation action=dispose`. Following the advertised route fails, and the deadline keeps charging cash.
- **Fix:** publish `enablingTool: 'manage_predation action:dispose'` (and include `herdId` and allowed methods), or add a `dispose` action to `manage_livestock`.
- **Regression scenarios:**
  - Positive: from the observation, calling the disclosed tool with `action=dispose`, `herdId`, `method=render` clears the disposal record.
  - Negative: an invalid method returns `VALIDATION_ERROR` and posts nothing.

## F47-2 — Deadline severity differs between notice and charge

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbol:** `waste-system.ts` Night inspection (641, `deadStockDeadlineHours(0.5)`) vs `predation.ts#deadStockDisposalGate` (619-623, real severity) and observe-views.ts:1087-1095
- **Why it matters:** for a herd with severity 1 the published window is 72h but the inspection charges at 48h. The agent can be fined while still inside the window the notice showed it.
- **Fix:** derive severity per herd inside the inspection loop (same `deadStockConditionSeverity` inputs) instead of the fixed 0.5.
- **Regression scenarios:**
  - Positive: severity-1 herd disposed at 60h → no missed-duty charge.
  - Negative: severity-1 herd at 80h → charged once.

## F47-3 — Disposal action is fragmented off the livestock tool

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `predation.ts` dispose (98-121); `MANAGE_LIVESTOCK_ACTIONS` (registry-livestock.ts:3361-3392) has no dispose
- **Why it matters:** deadstock is a livestock concern but its only action lives in the predation tool, so an agent reasoning about livestock has to discover an unrelated domain tool.
- **Fix:** add `dispose` to the livestock action table, delegating to the same engine, or document the cross-domain route in the livestock observation.
- **Regression scenarios:**
  - Positive: `manage_livestock action:dispose` disposes and costs the same as the predation route.
  - Negative: no deadstock → `INSUFFICIENT_INVENTORY`-style refusal, no charge.

## F47-4 — Aggregate deadstock can survive the sale gate

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `livestock-sale-gate.ts` dead check (602-619); `livestock-cohorts.ts#saleGateForHerd` individual checks (1736-1783)
- **Why it matters:** the deadstock block reads individual animal records. A herd represented in aggregate whose deaths exist only as movement records is not blocked from sale there, though the disposal clock still charges it. This is an edge-case inconsistency, not proven phantom revenue (head counts normally already exclude deaths).
- **Fix:** also refuse when the herd has undisposed `death` movements (pairing via `pairedDisposalClear`).
- **Regression scenarios:**
  - Positive: aggregate herd with one undisposed death → sale refused with `DEADSTOCK_NOT_SALEABLE`.
  - Negative: after `dispose`, the same herd sells normally.
