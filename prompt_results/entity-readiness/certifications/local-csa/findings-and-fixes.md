# Findings and fixes — `local_csa` (re-run, source-verified)

Severity definitions as in the prompt. Re-derived from current `src/`.

| ID | Severity | Finding |
|---|---|---|
| CER-01 | High | Observation bare-counter `recordsComplete` contradicts the sale gate |
| CER-02 | Medium | Advertised flat 12% premium prorated by enrolled acres / sale units |
| CER-05 | Medium | Evidence-free record call increments a counter and returns OK |
| CER-12 | Low (downgraded) | `sell_direct` passes a boolean outlet flag instead of the catalog certification id |
| CER-03 | Low | Engine header comment says certifications never block a sale |
| CER-04 | Low (resolved) | `get_programs` omits certifications, but `get_certifications` exposes them |
| CER-06 | Low (resolved) | Transitional definition shadowing — deduped by helper |

### CER-01 — Observation `recordsComplete` contradicts sale gate (High)
- **Evidence:** `observe-views.ts:922-925` counter vs `certifications.ts#certificationRecordsComplete:443-474`. **Class:** source-verified.
- **Fix:** call `certificationRecordsComplete` in the sales-view mapping.
- **Positive:** observation false until dated record exists. **Negative:** bare counter never reports complete.

### CER-02 — Premium prorated (Medium)
- **Evidence:** `certifications.ts#certificationPremiumPct:258-263`; six sale handlers pass `saleUnits`; only `markets.ts:645` publishes basis. **Class:** source-verified.
- **Fix:** surface basis in every sale result. **Positive:** effective rate disclosed. **Negative:** caller premium cannot override.

### CER-05 — Evidence-free record posts OK (Medium)
- **Evidence:** `certification.ts:254-263,294-326`; `certifications.ts#recordCertificationPractice:737-772`. **Class:** source-verified.
- **Fix:** require evidence or stop counter bump. **Positive:** dated record persisted. **Negative:** evidence-free call rejected.

### CER-12 — Boolean outlet flag instead of catalog id (Low, downgraded from Medium)
- **Evidence:** `market-channels.ts:923` passes `outletRequiresCertification: channel.requires_certification !== undefined` (boolean); engine supports `outletCertification` string (`certifications.ts:894-895`) and `certificationOutletMatches:433-440` compares to `definition.id`, but no caller supplies it. Mitigation: `market-channels.ts:427-448` enforces exact-id buyer access before the sale, and `food_hub` is the only certification-requiring outlet (`markets.json:145`), so the practical premium restriction holds. **Class:** source-verified.
- **Fix:** pass `outletCertification: channel.requires_certification` (string) to `resolveCertificationSale` in `market-channels.ts#sell_direct`.
- **Positive:** 12% premium fires only where `requires_certification === 'local_csa'`. **Negative:** a claim for a different program cannot earn the premium at `food_hub` even if the access gate is weakened.

### CER-03 — Header comment (Low)
- **Evidence:** `certifications.ts:5` vs `:1006-1013`. **Class:** source-verified.
- **Fix:** reword. **Positive:** comment matches behavior. **Negative:** n/a.

### CER-04 / CER-06 — resolved (Low)
- **Evidence:** `get_certifications:340-439` exposes the program; `certificationsWithTransitional:164-173` dedupes against catalog. **Class:** source-verified.
- **Fix:** none. **Positive:** program visible exactly once. **Negative:** n/a.

## Now-resolved / reclassified
- **CER-12 downgraded Medium → Low:** the exact-id buyer-access gate at `market-channels.ts:427-448` now enforces the catalog id before settlement, so the premium restriction is practically upheld; only the resolver argument remains imprecise (source-verified).
- **CER-04/CER-06 resolved** by current source; no commit in the audited window touched these files.
- No source/test/config/catalog/`lat.md/`/golden artifact modified.
