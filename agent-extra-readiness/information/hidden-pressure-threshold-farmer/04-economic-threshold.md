# 04 — Economic threshold

**Intent.** `lat.md/precision-agronomy.md#Pest pressure:33-35`: degree days and economic thresholds "drive treatment" and "set the intervention threshold"; the prompt's suspected seam is that `economicThresholdPressure` may only be published.

**What actually works (crop pests).** `src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice:1394-1455` computes a treatment via `pestTreatmentDecision` (pests.ts:338) using pressure `1 - quality`, crop value and stage susceptibility. `scout_field` stores `{treat, economicThreshold, currentPressure, profileId}` in `field.scoutingHistory` (field-work.ts:598-622). `spray_field` calls `sprayThresholdBlock` (field-work.ts:95-136) which rejects a fresh below-threshold scout with `BELOW_ACTION_THRESHOLD`. **Probe (`probe-threshold.ts`, seed 1):** `scout_field` returned advice "above economic threshold: treatment is expected to pay", `economicThreshold: 0.07`, `currentPressure: 0.184`, `treat: true`; with the stored `treat` forced false (harness setup), `spray_field` returned `BELOW_ACTION_THRESHOLD`. So a threshold genuinely gates a real crop treatment.

**What is broken.**

- The named helper is dead: `grep` finds `economicThresholdPressure` only at its definition (`pests.ts:387`). The same is true of `pestDegreeDayPressure:298`, `pestLossBand:494`, `pestDailyGrowth:427`, and `projectResistanceTrajectory:552`. `pestTreatmentDecision` duplicates the threshold formula inline (`cost / (fullLossCents * efficacy)`, pests.ts:371-374), so gameplay is correct but the documented symbol is not the one driving it (F2).
- The **wildlife** path has no threshold decision at all. `src/farmbench/engine/wildlife.ts#installWildlifeControl:343` and the tool at `registry/wildlife.ts:108-133` charge `acres × costCentsPerAcre` and store a control; no pressure, expected loss, or payback is consulted. `wildlifeAlerts` only says "use install_wildlife_control" on a noisy pressure ≥ 0.3. **Probe (`probe-main.ts`):** at observed pressure 0.27 the agent bought a deer fence for 208000¢ with no threshold field in the result (F3).

**Verdict.** Split: the crop-pest economic threshold drives `spray_field` correctly; the docs' named helper is dead code, and the vertebrate pressure this audit is about never reaches any economic decision.

**Fix.** Make `pestTreatmentDecision` call `economicThresholdPressure` so the documented helper is load-bearing; add a `wildlifeTreatmentDecision` that compares observed pressure and preventable loss against `WILDLIFE_CONTROLS[id].costCentsPerAcre`, store it on the wildlife scouting record, and have `install_wildlife_control` surface/enforce it.
