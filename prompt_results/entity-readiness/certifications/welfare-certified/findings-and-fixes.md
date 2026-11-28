# Findings and fixes — `welfare_certified` (re-run, source-verified)

Severity definitions as in the prompt. Re-derived from current `src/`.

| ID | Severity | Finding |
|---|---|---|
| CER-10 | High | `recordWelfareReputation` defined but has no callers; welfare records never move processor standing |
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-09 | High | 8% premium unreachable in a fresh 365-day run (1-year transition) |
| CER-02 | Medium | Advertised flat 8% premium prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-03 | Low | Engine header comment says certifications never block a sale |
| CER-04 | Low (resolved) | `get_programs` omits certifications, but `get_certifications` exposes them |
| CER-06 | Low (resolved) | Transitional definition shadowing — deduped by helper |

### CER-10 — `recordWelfareReputation` uncalled (High)
- **Evidence:** `reputation.ts:325-336` defines it; grep across `src/` finds no callers. Processor standing is read at `tools/registry/markets.ts:1268,1345`, but only `recordProcessorStanding` (`reputation.ts:301`, `programs.ts:990`) writes it. **Class:** source-verified.
- **Fix:** call `recordWelfareReputation(state, herdId, welfareScore)` from the welfare record/audit handler (e.g. `registry/certification.ts#log_certification_record` or the night audit outcome in `finance/lending-night.ts`) with a state-derived score.
- **Positive:** a passing/failing welfare audit moves processor standing by ±1/negative delta as defined. **Negative:** a forged welfare score in tool args cannot move standing.

### CER-01 — Observation `recordsComplete` contradicts sale gate (High)
- **Evidence:** `observe-views.ts:922-925` counter; sale gate `certifications.ts#certificationRecordsComplete:443-474`. **Class:** source-verified.
- **Fix:** call `certificationRecordsComplete` in the sales-view mapping.
- **Positive:** observation false until dated record exists. **Negative:** bare counter never reports complete.

### CER-09 — 8% premium unreachable in-run (High)
- **Evidence:** catalog `transition_years:1` (`certifications.json:66`); `certifications.ts:176-181` true for days 1–365; `createCertificationApplication:712-728` sets `certifiedAt = start+365`; `activeCertifications:211-215` excludes `applying`. **Class:** source-verified arithmetic + committed-artifact. The prompt's "in-year reachable" premise is not satisfied.
- **Fix:** set `transition_years: 0` for an in-year welfare claim (as `organic_transitional` does), or document/flag the premium as carryover-only in `get_certifications` and catalog description. Honest disclosure already exists (`CONFIRM_REQUIRED`, `reachableThisRun:false`), which limits misleading-ness but not capability.
- **Positive:** a day-1 enrolment yields `status:'certified'` and a record-gated 8% premium at eligible outlets. **Negative:** an in-year claim cannot claim the premium without the transition completing.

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
- **Evidence:** `get_certifications:340-439` exposes the program; `certificationsWithTransitional:164-173` dedupes against the catalog row. **Class:** source-verified.
- **Fix:** none. **Positive:** program visible exactly once. **Negative:** n/a.

## Now-resolved / reclassified
- **CER-04/CER-06 resolved** by current source (no commit in the audited window touched these files).
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
