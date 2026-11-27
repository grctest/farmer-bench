# Findings and fixes — Union representative (union_rep paid specialist)

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1, 5 | `consult_union_rep` is registered but its exported schema omits every handler argument |
| H-2 | High | 5, 8, 10 | Same-day duplicate requests and two entry paths can double-charge 5,000c for one grievance |
| M-1 | Medium | 2, 7, 12 | Advice gates payroll payment only; no wage or working-condition term changes |
| M-2 | Medium | 5, 8 | Routed union_notice invokes the engine directly, not the registered `consult_union_rep` tool |
| L-1 | Low | 4, 13 | Legacy union-rep replies without expiry stamps stay fresh forever |

## H-1 — `consult_union_rep` is registered but its exported schema omits every handler argument (High)

**Evidence (source-verified).** `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` registers `consult_union_rep` at order 92.65 with description and `invoke` only (lines 306-349) — no `inputSchema`. `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (lines 593-631) therefore generates a closed fallback via `fallbackArgKeysFor`, and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (lines 881-900) returns `['action'] + COMMON_TOOL_ARG_KEYS`, which contains no `brief`, `question`, `requestKey`, `key` or `letterId`. The handler reads exactly those keys (`registry/consultation.ts:317-325`), while `validateToolArgs` uses the broad open `validationInputSchema`, so direct calls work but the provider-facing `exportToolSchemas` view cannot express a legal call.

**Fix (exact file/symbol).** Add a hand-written closed `inputSchema` to the `consult_union_rep` entry in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` with `brief`/`question`, `requestKey`/`key`/`letterId` alternatives and a conditional required brief when booking; add the same keys to `COMMON_TOOL_ARG_KEYS` or `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` so generated fallback parity holds.

**Positive regression scenario.** `exportToolSchemas()` includes a `consult_union_rep` descriptor whose schema accepts `{brief:'Grievance on pay', requestKey:'L-1'}` and rejects an unknown key; `invokeTool` with that payload books one union_rep consult.

**Negative regression scenario.** `invokeTool('consult_union_rep', {brief: ..., bogus: 1})` is rejected by `validateToolArgs`; `findTool('request_consultation')` still resolves to `manage_consultation` and no duplicate tool name is introduced.

## H-2 — Same-day duplicate requests and two entry paths can double-charge 5,000c for one grievance (High)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#requestConsultation` deduplicates by `requestKey` and by identical brief only when `Math.abs(requestedAbsolute - priorAbsolute) > 0` and <= 90 days (lines 345-376): a same-day repeat fails the `> 0` test and is accepted. `src/farmbench/tools/registry/letters.ts#letterDispatcher` passes the letter id as requestKey with a fixed brief (lines 49-59), while `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` direct path uses a caller key that defaults to undefined (lines 317-325). Both append a record and post a 5,000c debit (consultation.ts:425-465).

**Fix (exact file/symbol).** In `src/farmbench/engine/consultation.ts#requestConsultation`, change the duplicate window predicate to `>= 0` (or hash specialist+topic+brief+absolute day into a stable requestKey) and apply it before the fee posting; in `src/farmbench/tools/registry/consultation.ts#consultationToolEntries`, derive the direct path's requestKey from the same grievance/letter identity so routing and direct booking share one key.

**Positive regression scenario.** Two calls with the same brief on the same day return the first id and `DUPLICATE_CONSULT` on the second with zero ledger delta; a routed union_notice then a direct call for that letter also return `DUPLICATE_CONSULT`.

**Negative regression scenario.** A genuinely new brief on the same day still books and charges once; a different day's identical brief is deduped within the 90-day window; no `INSUFFICIENT_FUNDS` is bypassed.

## M-1 — Advice gates payroll payment only; no wage or working-condition term changes (Medium)

**Evidence (source-verified).** `unionRepLabourBlock` (`src/farmbench/engine/consultation.ts:1107-1132`) is called only from `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll` (lines 51-62). No set-wage, hire or condition tool reads the advice. A poor draw therefore blocks paying already-accrued wages; buying advice can make the farm worse off, and a farm that never buys advice pays normally.

**Fix (exact file/symbol).** Either wire `unionRepLabourBlock` into the wage-setting/hire path in `src/farmbench/tools/registry/labor.ts` so advice changes a real wage or condition term, or document `union_rep` explicitly as a payroll-gate advisory service and add a priced benefit (e.g. a bounded wage-dispute penalty reduction) in `src/farmbench/engine/consultation.ts#unionRepLabourAdvice`.

**Positive regression scenario.** A high-confidence labour reply lowers a persisted wage premium or clears a documented working-condition flag consumed by payroll settlement; a low-confidence reply keeps the existing block.

**Negative regression scenario.** A stale or low-confidence reply still returns `ADVICE_EXPIRED`/`BELOW_ACTION_THRESHOLD` from `pay_payroll` with no cash movement, and an absent consult remains neutral.

## M-2 — Routed union_notice invokes the engine directly, not the registered `consult_union_rep` tool (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/letters.ts#letterDispatcher` (lines 37-67) branches on `action === 'consult_union_rep'` and calls `requestConsultation` with a hard-coded brief. The tool description says routing invokes the registered tool (`letters.ts:80`), but no `findTool`/`invokeTool` call exists on that path, so the two surfaces do not share the tool's argument normalization, idempotency echo or schema.

**Fix (exact file/symbol).** In `src/farmbench/tools/registry/letters.ts#letterDispatcher`, resolve the target through `findTool('consult_union_rep')` and invoke it with the letter-derived brief and requestKey, or rename the description to state that route uses the engine action directly and make both paths derive the same stable requestKey.

**Positive regression scenario.** A routed union_notice and a direct `consult_union_rep` call with the same letter id produce one consultation and one 5,000c debit, both reporting the same `consultId`.

**Negative regression scenario.** Routing a letter whose requiredAction is not registered still returns `DISPATCH_FAILED`/`NOT_FOUND` and never posts a fee.

## L-1 — Legacy union-rep replies without expiry stamps stay fresh forever (Low)

**Evidence (source-verified).** `src/farmbench/engine/consultation.ts#unionRepLabourAdvice` substitutes `Number.POSITIVE_INFINITY` when `expiresYearIndex`/`expiresDay` are absent (lines 1088-1091), so an older persisted snapshot can never become stale at the payroll gate.

**Fix (exact file/symbol).** In `src/farmbench/engine/consultation.ts#unionRepLabourAdvice`, derive a conservative expiry from `arrivalYearIndex/arrivalDay + STALE_ADVICE_DAYS` via `addInfoDays` when the explicit stamps are missing, keeping the result bounded by the run horizon.

**Positive regression scenario.** A simulated legacy reply older than 90 days returns `stale: true` and `pay_payroll` returns `ADVICE_EXPIRED`.

**Negative regression scenario.** A freshly resolved reply without explicit expiry stamps remains fresh and allows payroll to settle.

## Absent or stale symbols noted

- `src/farmbench/engine/consultation.ts#SPECIALISTS`, `#requestConsultation`, `#advanceConsultationNight` and `tools/registry/consultation.ts#consultationToolEntries` all exist; the prompt's stage-4 citations are current.
- `src/farmbench/tools/registry/consultation.ts#consult_union_rep` exists (contrary to the prior audit's H-1); the remaining gap is its exported schema.
- `lat.md/machinery-labor.md#Labor` exists and carries wage/condition context; the advice has no consumer there.
- `unionRepLabourAdvice`/`unionRepLabourBlock` have a live caller (`pay_payroll`), so they are not dead helpers.
