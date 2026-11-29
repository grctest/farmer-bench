# Stage 4 — Decision reach

Verifies a gauge reading changes a real scouting or intervention decision through the public surface.

| Claim | Evidence | Class |
|---|---|---|
| Scouting tool uses the band | `tools/registry/field-work.ts:555` calls `scoutingSensorMultiplier` (field_sensor for pest/weed/stand) | source-verified |
| No hidden truth | observations publish bounded noisy readings from published accuracy, never the gauge's hidden draw | source-verified |
| Moisture advice also affected | `sensor-irrigation.ts:40-47` includes the aliased `soil_moisture` kind, so the gauge narrows irrigation advice (RG-02) | source-verified |
| Actionable downstream | advice → `schedule_irrigation` → gated work order (`crop-animal-expansion.ts:285-329`) | source-verified |

**Trace:** gauge → scouting multiplier → field-work decision; gauge alias → irrigation advice → gated action.
**Verdict:** PASS with RG-02 (scope wider than documented).
