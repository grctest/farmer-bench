# Findings and fixes — `organic` (re-run, source-verified)

Severity definitions as in the prompt. Re-derived from current `src/`; prior report used only for ID continuity.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | `buildObservation` reports bare-counter `recordsComplete` contradicting the sale gate |
| CER-02 | Medium | Advertised flat 18% premium prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-03 | Low | Engine header comment still says certifications never block a sale |
| CER-04 | Low (resolved) | `get_programs` omits certifications, but `get_certifications` exposes them |
| CER-06 | Low (resolved) | `ORGANIC_TRANSITIONAL_DEFINITION` shadowing — deduped by helper, catalog is authority |

### CER-01 — Observation `recordsComplete` contradicts sale gate (High)
- **Evidence:** `observe-views.ts:922-925` `recordsComplete = application.recordCount >= (definition?.annual_record_requirement ?? 0)`; sale gate `certifications.ts#certificationRecordsComplete:443-474` requires dated per-year evidence. View reaches `buildObservation().sales.credentials` (`observe-views.ts:1008`, `observe.ts:2538`). **Class:** source-verified.
- **Fix:** call `certificationRecordsComplete(application, definition, clock)` in `observe-views.ts` sales view (needs catalog definition + clock, both in scope).
- **Positive:** observation and sale gate agree with evidence-free counters reported false. **Negative:** a bare counter with no dated records never reports completion.

### CER-02 — Premium prorated (Medium)
- **Evidence:** `certifications.ts#certificationPremiumPct:258-263` scales by `min(1, acres/saleUnits)`; every sale handler supplies `saleUnits`; only `markets.ts:645` returns `prorationBasis`. **Class:** source-verified.
- **Fix:** publish `enrolledAcres`, `saleUnits`, `prorationBasis` in every sale result, or pay the published flat premium when the agent supplies no `saleUnits`.
- **Positive:** sale result states the effective rate and basis. **Negative:** a caller-supplied premium never overrides the engine-derived rate.

### CER-05 — Evidence-free record posts OK (Medium)
- **Evidence:** `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772` increments `recordCount` when `evidence === undefined`. **Class:** source-verified.
- **Fix:** require evidence in `log_certification_record` (return `VALIDATION_ERROR` when absent) or stop incrementing `recordCount` without a filed record.
- **Positive:** a record call with field/herd/kind/day/year persists a dated record. **Negative:** a call without evidence returns `VALIDATION_ERROR` and no counter change.

### CER-03 — Header comment (Low)
- **Evidence:** `certifications.ts:5` "Nothing here blocks a sale" while `resolveCertificationSale:1006-1013` withholds premium. **Class:** source-verified.
- **Fix:** reword to "no sale is blocked; the premium is withheld and fraud is priced". **Positive:** comment matches behavior. **Negative:** n/a (doc-only).

### CER-04 — `get_programs` exposure (Low, resolved)
- **Evidence:** `observe.ts#get_programs:1217-...` returns FSA/CRP only; `get_certifications:340-439` exposes all catalog programs including `organic`. **Class:** source-verified.
- **Fix:** none required for agent capability; optionally cross-link `get_certifications` from `get_programs` description. **Positive:** agent finds organic terms via `get_certifications`. **Negative:** n/a.

### CER-06 — Transitional definition shadowing (Low, resolved)
- **Evidence:** `certificationsWithTransitional:164-173` appends `ORGANIC_TRANSITIONAL_DEFINITION` only when the id is absent; catalog already carries `organic_transitional` (`certifications.json:34-61`), so no duplicate. **Class:** source-verified + committed-artifact.
- **Fix:** none; keep catalog as authority. **Positive:** exactly one organic_transitional definition. **Negative:** n/a.

## Now-resolved / reclassified
- **Organic 18% premium cannot fire in 365 days — reclassified as honest design:** `certificationUnreachableThisRun`, `CONFIRM_REQUIRED`, and `reachableThisRun:false` disclose it (source-verified). Not a defect under this prompt's terms.
- **CER-04 and CER-06 — resolved:** see above. No commit in the audited window changed these files; resolution is source-verified current behavior.
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
