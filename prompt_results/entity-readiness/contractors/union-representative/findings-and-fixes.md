# Findings and fixes — Union representative (`union_rep` paid specialist)

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 2, 7, 12 | Advice gates payroll payment only; no wage or working-condition term changes |
| M-2 | Medium | 5, 8 | Routed union_notice invokes the engine directly, not the registered consult_union_rep tool |
| L-1 | Low | 4, 13 | Legacy union-rep replies without expiry stamps stay fresh forever |

## M-1 — Advice gates payroll payment only; no wage or working-condition term changes (Medium)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#unionRepLabourBlock` callers searched repo-wide: the only live caller is `src/farmbench/tools/registry/labor-payroll.ts:51` (`pay_payroll`). No wage-setting, hire or condition tool reads `unionRepLabourAdvice`. A poor draw blocks paying already-accrued wages; a farm that never buys advice pays normally.

**Fix (exact file/symbol).** Wire `unionRepLabourBlock` into `src/farmbench/tools/registry/labor.ts` wage/hire path so advice changes a persisted wage or condition term, or document union_rep explicitly as a payroll-gate advisory and add a priced benefit in `consultation.ts#unionRepLabourAdvice`.

**Positive regression scenario.** A high-confidence labour reply lowers a persisted wage premium or clears a working-condition flag consumed by payroll settlement.

**Negative regression scenario.** A stale or low-confidence reply still returns ADVICE_EXPIRED/BELOW_ACTION_THRESHOLD from pay_payroll with no cash movement; an absent consult stays neutral.

## M-2 — Routed union_notice invokes the engine directly, not the registered consult_union_rep tool (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/letters.ts#letterDispatcher:49-59` calls `requestConsultation` with a hard-coded brief and the letterId as requestKey; the description at :94 still says a union_notice routes to the registered tool, but no `findTool`/`invokeTool` call exists on that path.

**Fix (exact file/symbol).** In `letters.ts#letterDispatcher`, resolve via `findTool('consult_union_rep')` and invoke with the letter-derived brief/requestKey, or correct the description to state the engine action is used directly (both paths now derive one requestKey from the letter id).

**Positive regression scenario.** A routed notice and a direct consult_union_rep call with the same letter id yield one consultation and one 5,000c debit with the same consultId.

**Negative regression scenario.** Routing a letter whose requiredAction is not registered returns DISPATCH_FAILED/NOT_FOUND and never posts a fee.

## L-1 — Legacy union-rep replies without expiry stamps stay fresh forever (Low)

**Evidence (source-verified).** `consultation.ts#unionRepLabourAdvice:1088-1091` substitutes `Number.POSITIVE_INFINITY` when expiresYearIndex/expiresDay are absent, so an older persisted snapshot can never become stale at the payroll gate.

**Fix (exact file/symbol).** In `consultation.ts#unionRepLabourAdvice`, derive a conservative expiry from arrivalYearIndex/arrivalDay + STALE_ADVICE_DAYS via `addInfoDays` when explicit stamps are missing, bounded by the run horizon.

**Positive regression scenario.** A simulated legacy reply older than the stale window returns stale:true and pay_payroll returns ADVICE_EXPIRED.

**Negative regression scenario.** A freshly resolved reply without explicit stamps remains fresh and allows payroll to settle.

## Now-fixed items (stale findings resolved in current source)

### H-1 — consult_union_rep exported schema omitted every handler argument — FIXED

**Evidence (source-verified).** `tools/registry/consultation.ts:313-324` now declares a closed `inputSchema` with brief/question/requestKey/key/letterId and `anyOf` required brief|question; `registry.ts#exportToolSchemas` publishes it. The provider-facing representation can now express a legal call.

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.

### H-2 — Same-day duplicate booking / two-path double-charge — FIXED

**Evidence (source-verified).** `consultation.ts:362-367` now uses `>= 0` in the identical-brief window and `#requestConsultation:345-355` dedups by requestKey; the routed letter (`letters.ts:56-58`) and direct tool (`registry/consultation.ts:330,337`) both pass a requestKey, so one grievance books and charges once.

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.
