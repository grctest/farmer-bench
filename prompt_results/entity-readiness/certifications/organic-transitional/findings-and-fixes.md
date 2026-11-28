# Findings and fixes — `organic_transitional` (re-run, source-verified)

Severity definitions as in the prompt. Re-derived from current `src/`.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the 2-record sale gate |
| CER-02 | Medium | Advertised flat 9% premium prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-03 | Low | Engine header comment says certifications never block a sale |
| CER-04 | Low (resolved) | `get_programs` omits certifications, but `get_certifications` exposes them |
| CER-06 | Low (resolved) | Transitional definition shadowing — deduped by helper |

### CER-01 / CER-08 — Observation `recordsComplete` contradicts sale gate (High)
- **Evidence:** `observe-views.ts:922-925` uses `recordCount >= annual_record_requirement` (2 for this program); sale gate `certifications.ts#certificationRecordsComplete:443-474` requires 2 dated records per certified year. View surfaces in `buildObservation().sales.credentials` (`observe-views.ts:1008`, `observe.ts:2538`). Stale CER-08 was the same defect specialized to the two-record count; folded here. **Class:** source-verified.
- **Fix:** call `certificationRecordsComplete` in the sales-view mapping using the catalog definition and clock already in scope.
- **Positive:** observation shows false until two dated, corroborated records exist. **Negative:** two bare counter increments never produce `recordsComplete:true`.

### CER-02 — Premium prorated (Medium)
- **Evidence:** `certifications.ts#certificationPremiumPct:258-263`; all six sale handlers pass `saleUnits`; only `markets.ts:645` publishes `prorationBasis`. **Class:** source-verified.
- **Fix:** surface `enrolledAcres`/`saleUnits`/`prorationBasis` in every sale result.
- **Positive:** result discloses effective 9%-or-prorated rate. **Negative:** caller-supplied premium cannot override engine rate.

### CER-05 — Evidence-free record posts OK (Medium)
- **Evidence:** `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772`. **Class:** source-verified.
- **Fix:** require evidence or stop incrementing `recordCount` without a filed record.
- **Positive:** dated record persisted. **Negative:** evidence-free call returns `VALIDATION_ERROR`, no counter change.

### CER-03 — Header comment (Low)
- **Evidence:** `certifications.ts:5` vs premium withholding at `:1006-1013`. **Class:** source-verified.
- **Fix:** reword header. **Positive:** comment matches behavior. **Negative:** n/a.

### CER-04 — `get_programs` exposure (Low, resolved)
- **Evidence:** `get_certifications:340-439` exposes the program; `get_programs` (observe) covers FSA/CRP only. **Class:** source-verified.
- **Fix:** optional cross-link in description. **Positive:** agent finds the program. **Negative:** n/a.

### CER-06 — Transitional definition shadowing (Low, resolved)
- **Evidence:** `certificationsWithTransitional:164-173` appends only when absent; catalog carries the row (`certifications.json:34-61`). **Class:** source-verified + committed-artifact.
- **Fix:** none. **Positive:** exactly one definition. **Negative:** n/a.

## Now-resolved / reclassified
- **Stale CER-08 folded into CER-01** (same root cause, not a second defect).
- **CER-04/CER-06 resolved:** current source exposes and dedupes correctly; no commit in the audited window touched these files.
- **Reachability premise verified true** for this entity (0 transition years → day-1 certified), source-verified; no unreachability finding.
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
