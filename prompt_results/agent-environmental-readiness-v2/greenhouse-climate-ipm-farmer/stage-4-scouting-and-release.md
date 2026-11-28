# Stage 4 — Scouting and release

**Verdict: works, with one cash fail-open.** Scouting is seeded-noisy and paid, beneficial release is compatibility-gated and reduces pressure, and a high count raises an alert. **[source-verified]**

**Design intent.** `lat.md/precision-agronomy.md#Beneficial insects` expects noisy scouting and effect-carrying releases.

**Current source trace.**
- `greenhouse-climate.ts#scoutGreenhouse:410-451`: requires ≥3 days since last scout, draws `uniform(seed,'imagery',day,'sticky:'+fieldId,0)`, count = `min(40, floor(noise×40×(0.5 + degreeHours/600)))`, charges `GREENHOUSE_SCOUT_COST_CENTS = 1000` via `chargeGreenhouseEnergy`, and stamps `stickyCount`/`lastScout*`.
- `#releaseGreenhouseBeneficials:454+` increments `beneficialReleases` up to the field cap; `tools/registry/greenhouse.ts:125-185` validates `beneficialId` via `isBeneficialId`, checks `targetPestIds` against crop pests (rejects `INCOMPATIBLE_BENEFICIAL`) and may consume a persisted beneficial input lot.
- Disease suppression: each release subtracts 0.15 from the humidity factor, capped 0.5, floored at 1 (85% RH: 1.35 → 1.05 with two releases). `greenhouseAlerts` raises a pest alert with enabling tool at sticky ≥ 20; status sets `nextTool` accordingly. **[source-verified]**

**Runtime probe.** Disease factor with/without releases probe-confirmed (stage 3). **[runtime-probed]**

**What works / gaps.** All three prompt sub-checks pass. Gap: `scoutGreenhouse:434-450` charges via `chargeGreenhouseEnergy`, reports `costCents:0` when the charge is skipped, but still writes `stickyCount` — a broke farm gets a free scout. **[source-verified]**

**Fix (Low).** Return `INSUFFICIENT_FUNDS` from `scoutGreenhouse` when the charge cannot be posted.
