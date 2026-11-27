# Stage 3 — Flight gating

**Question:** are flyable and non-flyable days actually distinguished by `forageIndex` and the temperature bands?

**Source-verified (`src/farmbench/engine/apiary-quality.ts`):**
- `:24,31,37` — `FORAGE_MIN_BLOOM_TEMP_C = 12`, `FORAGE_MAX_BLOOM_TEMP_C = 35`, `FORAGE_OPTIMAL_MAX_TEMP_C = 32` — live, ordered (12 < 32 < 35).
- `:358-408` — `forageIndex({tMaxC,tMinC,windMs,precipMm,blooming,smokeIndex,droughtSeverity})`:
  - driving rain `>5 mm` **while blooming** → `0`;
  - `tMax < 12 || tMax > 35` → `tempScore = 0.2`; `18 <= tMax <= 32` → `1`; otherwise `0.65`;
  - wind `<=4 m/s` → `1`, else floor `0.2`; rain discount `1 - precip/5`; frost `tMin < 2` → `0.7`; bloomless floor `FORAGE_DEARTH_FLOOR = 0.3`; smoke/drought multipliers.
- Live callers: `bees.ts:1090-1098` (daily gain) and `observe-views.ts:2295-2310` (observation).

**Assessment:** Flight gating is real and nuanced, but the prompt's "fall to zero on cold, hot, wet or windy days" is **not** source-verified: only driving rain on a blooming day yields exactly 0; cold/hot/windy days floor at 0.2×other factors, and bloomless days at 0.3. This is consistent with `lat.md/enterprise-economics.md:25` ("drops to FORAGE_DEARTH_FLOOR rather than zero"), so the *docs* are right and the prompt's stricter wording is not.

**Finding (LOW):** the comment at `apiary-quality.ts:34-35` says `FORAGE_MAX_BLOOM_TEMP_C (38 C)` while the value is 35 — stale comment. **Fix:** correct the comment to 35.
