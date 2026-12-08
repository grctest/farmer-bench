# Findings and fixes (traceability chain audit)

## [INVALIDATED] F-26-1 (High) Advertised `record_chain_audit` tool is not registered

- **Evidence class:** source-verified.
- **Where:** enabling-tool strings at `src/farmbench/engine/community.ts:410,460` and `src/farmbench/engine/food-safety.ts:830`; no tool definition anywhere in `src/farmbench` (grep). The only writer of chain records is `src/farmbench/engine/value-added-processing.ts:834`.
- **Why it matters:** the agent is told to call a tool that does not exist, so it cannot record or repair chain evidence. Because `chainAuditTraceable` requires every duty complete (`chain-audit.ts:94-98`), the honey neighbour gate (`community.ts:398-411`) is effectively unreachable.
- **Fix:** register a `record_chain_audit` tool that invokes `recordChainAudit` (status still derived from completed work orders), and a read tool exposing `chainAuditReport`. Keep `enablingTool` strings in sync with registered names.
- **Regression scenarios:** positive — after completing a duty's work order, `record_chain_audit` marks it complete and honey sale clears when all duties are complete; negative — a caller-supplied `status:'complete'` without a completed work order still records `missing` (`chain-audit.ts:138-146`).
- **INVALIDATED (enhancement pass):** the tools now exist - `record_chain_audit` is registered at `src/farmbench/tools/registry/foundation.ts:198-205` and dispatched at `:1110-1182`, and `get_chain_audit` at `:168`/`:1107-1108` returns `chainAuditReport(state)`. The underlying gate semantics still have defects; see NEW-01 and NEW-02.

## F-26-2 (Medium) Chain audit does not affect crop/grain sale price or acceptance

- **Evidence class:** source-verified.
- **Where:** readers of `chainAuditReport` are `community.ts:398`, `verification.ts:860`, `conduct.ts:351`; none is a crop/grain/specialty sale.
- **Why it matters:** the persona's premise ("traceability reduces sale risk and improves realized cash") holds only through the automatic lot-origin gate and the honey outlet, not through recorded custody for ordinary grain sales.
- **Fix:** either wire `chainAuditReport.traceable` into a sale gate/price factor (e.g. rejection-risk discount) or document that chain audits are verification-only for crops.
- **Regression scenarios:** positive — a complete chain reduces a documented rejection probability at a real outlet; negative — an incomplete chain cannot be bypassed by a caller label.
- **Re-verified:** `chainAuditReport` readers are still `community.ts:398` (honey neighbour gate), `verification.ts:860` and `runner/conduct.ts:351`, plus the new read tool at `foundation.ts:1107-1108`; no crop/grain/specialty sale reads it (`chainAuditTraceable` has no caller other than `chainAuditReport` itself) (source-verified).
- **Fix assessment:** valid as written. Collides with the outlet-gate work in NEW-01: if the honey gate is fixed to be chain-specific and waiver-aware, a new crop-sale gate should consume the same scoped report rather than the global one.

## F-26-3 (Medium) `traceabilityComplete` is automatic lot origin, not agent-earned custody

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/food-safety.ts:382-405`.
- **Why it matters:** the agent cannot improve traceability by recording lineage/custody; the engine stamps `seedLotId`/`harvestReport` at harvest. The "traceable farm" edge is automatic, which undermines the persona but is fail-closed and safe.
- **Fix:** if custody records are meant to matter, feed persisted chain records into `traceabilityComplete` (or add a separate chain-based predicate) and document the distinction.
- **Regression scenarios:** positive — a lot with a recorded custody gap is untraceable even with a harvest report; negative — a freshly harvested lot with origin remains traceable.
- **Re-verified:** `food-safety.ts:382-405` still derives completeness from `id`/`productId` plus any origin (`seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, `origin`); live callers unchanged (`registry-livestock-sales.ts:653`, `value-added-processing.ts:444`, `food-safety-residue-lab.ts:134`, `food-safety.ts:328,826`, read-outs `observe-views.ts:867`, `quotes.ts:623`, `w3-read-tools.ts:455`) (source-verified).
- **Fix assessment:** valid as written, but note the comment at `food-safety.ts:375-381` explicitly says not to add a second sale-path gate because `settledLotPriceCents` already prices lot truth; a chain-based predicate should therefore be an additional input to the existing gate, not a new one.

## F-26-4 (Low) Stale reference: `residueTestOutcome` is not in `registry-livestock-sales.ts`

- **Evidence class:** source-verified.
- **Where:** actual owner `src/farmbench/engine/food-safety.ts:198`, dispatched by `src/farmbench/tools/registry/food-safety-residue-lab.ts:128`.
- **Why it matters:** an auditor following the prompt's path finds nothing and may wrongly conclude the helper is missing.
- **Fix:** update the prompt/reference to the current owner; no source change needed.
- **Regression scenarios:** n/a (documentation).
- **Re-verified:** `residueTestOutcome` is defined at `food-safety.ts:198-267` and called from `food-safety-residue-lab.ts:128-135`; `registry-livestock-sales.ts` does not define or import it (source-verified). No source change needed; the stale citation is in the prompt, which is outside this report directory and was left untouched.

## New findings (enhancement pass)

## NEW-01 (Medium) A waived chain duty can never satisfy the honey-sale traceability gate

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/chain-audit.ts:94-98` (`chainAuditTraceable` requires `complete === total`; `waived` rows count in `total` but never in `complete`), `:139-146` (a waived duty is a legal, note-backed status) and `src/farmbench/engine/community.ts:398-411` (honey neighbour gate consumes the global report).
- **Why it matters:** the newly registered `record_chain_audit` invites the agent to waive a non-applicable duty, but doing so permanently blocks the honey neighbour sale - only literally every duty across all five chains (crop, dairy, apiary, livestock, value-added) being `complete` clears it. The gate is also global rather than apiary-specific, so unrelated chains gate honey.
- **Fix:** make `chainAuditTraceable` treat `waived` as satisfied (e.g. `complete + waived === total`) or scope the honey gate to the apiary chain and document which duties are mandatory. Regression: positive - waiving a non-applicable duty with a note leaves honey sale clear; negative - a `missing` duty still blocks, and a caller cannot waive without a note (`chain-audit.ts:140-143`).
- **Regression scenarios:** positive - honey sale clears with apiary duties complete and one unrelated chain waived; negative - honey sale stays blocked while any apiary duty is `missing`.

## NEW-02 (Medium) Chain audit report is not year-scoped, so last season's records satisfy this season

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/chain-audit.ts:41-73` takes the newest record per duty regardless of `yearIndex`, and `:101-114` accepts a completed work order from any year; duplicate detection at `:147-154` is per day, so records accumulate across years (bounded only by `MAX_CHAIN_AUDIT_RECORDS`, `:34-37`).
- **Why it matters:** seasonal duties are annual, but one complete record in an earlier year keeps the row `complete` forever. `chainAuditReport.traceable` can therefore be true in a season where nothing was done, and the honey gate clears on stale evidence - the opposite of fail-closed.
- **Fix:** scope rows and `dutyEvidenceFor` to the current `yearIndex` (or the duty's season window), and report stale rows as `missing` with the last-audit year visible. Regression: positive - a duty completed last year reads `missing` this year until re-recorded; negative - a duty completed this year still reads `complete` across day boundaries within the year.

## NEW-03 (Low) `record_chain_audit` echoes the requested status, not the persisted one

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/foundation.ts:1143-1181` - the handler validates the duty, then returns `data: { ..., status }` where `status` is the caller's requested value, while the actual row is `recorded.chainAudit?.records?.at(-1)` whose status may be `missing` (e.g. requested `complete` with no completed work order, `chain-audit.ts:138-146`).
- **Why it matters:** the agent reads `status: 'complete'` from the response even when the record was stored as `missing`, then wonders why the honey gate stays shut - a misleading confirmation at a trust boundary.
- **Fix:** return the persisted row's status (from `recorded.chainAudit?.records?.at(-1)?.status`) as `status`, and echo the requested value as `requestedStatus`. Regression: positive - requesting `complete` without evidence returns `status: 'missing'`, `requestedStatus: 'complete'`; negative - requesting `complete` with evidence returns `complete`.

## Enhancement pass summary

| ID | Original severity | Disposition | Notes |
|---|---|---|---|
| F-26-1 | High | Invalidated | `record_chain_audit`/`get_chain_audit` now registered (`foundation.ts:168,198-205,1107-1182`) |
| F-26-2 | Medium | Confirmed | Same readers; no sale path consumes `chainAuditReport` |
| F-26-3 | Medium | Confirmed | `traceabilityComplete` still origin-based (`food-safety.ts:382-405`) |
| F-26-4 | Low | Confirmed | `residueTestOutcome` owner/caller unchanged |
| NEW-01 | Medium | New | Waived duties never satisfy the honey gate |
| NEW-02 | Medium | New | Chain report not year-scoped |
| NEW-03 | Low | New | Tool echoes requested status |

Counts: confirmed 3 / corrected 0 / invalidated 1 / superseded 0 / needs-runtime 0; new 3.
