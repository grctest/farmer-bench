# Stage 3 — Capital (v4)

**Works.** `build_processing_line` sets `resaleValueCents: profile.capitalCents` (`src/farmbench/engine/value-added-processing.ts:299-306`), so install is NAV-neutral. **Fixed since v3:** `buildPostharvestLine` now also sets `resaleValueCents: profile.capitalCents` (`src/farmbench/engine/postharvest.ts:165`), removing the ~50% immediate NAV haircut (F-08). Capacity is enforced per day via `processedDayKey`/`processedTodayKgByLine` (`value-added-processing.ts:225-233,368-384`, F-11 FIXED).

**Verdict.** Both line builders are reachable, schema-complete (`build_processing_line`/`build_postharvest_line` in the fallback schema set) and NAV-correct. No open finding at this stage.
