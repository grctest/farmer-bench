# Findings and fixes - The greenhouse manager (greenhouse)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| GH2-DISEASE-TERM | Medium | Historical, not re-verified | Degree-hour disease term differs from the published status factor |

## GH2-DISEASE-TERM - Degree-hour disease term differs from the published status factor

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The Night disease advance uses a degree-hour/cold-night term that does not match the factor shown by the status readout, so the displayed disease pressure and the settled pressure can drift.

**Evidence.** Prompt note records G2-02; the engine is `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor` and `#advanceGreenhouseNight`. Not re-probed.

**Fix.** `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor`

**Regression scenarios.**

- Positive: The status factor equals the value the Night pass will apply for the same climate and crop.
- Negative: A stable climate leaves the factor unchanged between read and tick.

Back to the [pack index](README.md).
