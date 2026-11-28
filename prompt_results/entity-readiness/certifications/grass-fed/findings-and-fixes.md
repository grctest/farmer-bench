# Findings and fixes — `grass_fed` (re-run, source-verified)

Severity definitions as in the prompt. Re-derived from current `src/`.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-11 | High | 10% premium unreachable in a fresh 365-day run (1-year transition) |
| CER-02 | Medium | Advertised flat 10% premium prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-03 | Low | Engine header comment says certifications never block a sale |
| CER-04 | Low (resolved) | `get_programs` omits certifications, but `get_certifications` exposes them |
| CER-06 | Low (resolved) | Transitional definition shadowing — deduped by helper |

### CER-01 — Observation `recordsComplete` contradicts sale gate (High)
- **Evidence:** `observe-views.ts:922-925` counter vs `certifications.ts#certificationRecordsComplete:443-474`. **Class:** source-verified.
- **Fix:** call `certificationRecordsComplete` in the sales-view mapping.
- **Positive:** observation false until dated record exists. **Negative:** bare counter never reports complete.

### CER-11 — 10% premium unreachable in-run (High)
- **Evidence:** catalog `transition_years:1` (`certifications.json:79`); `certifications.ts:176-181` true for days 1–365; `createCertificationApplication:712-728` sets `certifiedAt = start+365`; `activeCertifications:211-215` excludes `applying`. Prompt's "in-year reachable" premise not met. **Class:** source-verified arithmetic + committed-artifact.
- **Fix:** set `transition_years: 0` for an in-year grass-fed claim, or label the premium carryover-only in `get_certifications` and the catalog description. Honest disclosure (`CONFIRM_REQUIRED`, `reachableThisRun:false`) already exists.
- **Positive:** day-1 enrolment yields certified status and record-gated 10% premium. **Negative:** in-year claim cannot collect premium before transition completes.

### CER-02 — Premium prorated (Medium)
- **Evidence:** `certifications.ts#certificationPremiumPct:258-263`; six sale handlers pass `saleUnits`; only `markets.ts:645` publishes basis. **Class:** source-verified.
- **Fix:** surface basis in every sale result. **Positive:** effective rate disclosed. **Negative:** caller premium cannot override.

### CER-05 — Evidence-free record posts OK (Medium)
- **Evidence:** `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772`. **Class:** source-verified.
- **Fix:** require evidence or stop counter bump. **Positive:** dated record persisted. **Negative:** evidence-free call rejected.

### CER-03 — Header comment (Low)
- **Evidence:** `certifications.ts:5` vs `:1006-1013`. **Class:** source-verified.
- **Fix:** reword. **Positive:** comment matches behavior. **Negative:** n/a.

### CER-04 / CER-06 — resolved (Low)
- **Evidence:** `get_certifications:340-439` exposes the program; `certificationsWithTransitional:164-173` dedupes against catalog. **Class:** source-verified.
- **Fix:** none. **Positive:** program visible exactly once. **Negative:** n/a.

## Now-resolved / reclassified
- **CER-04/CER-06 resolved** by current source; no commit in the audited window touched these files.
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
