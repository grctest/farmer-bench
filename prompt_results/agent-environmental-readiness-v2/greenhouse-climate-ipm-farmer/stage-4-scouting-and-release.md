# Stage 4 — Scouting and release

**Verdict: Works.** Scouting is seeded-noisy and paid, beneficial release is compatible-gated and reduces pressure, and a high count raises an alert.

**Design intent.** `lat.md/precision-agronomy.md#Beneficial insects` expects noisy scouting and effect-carrying releases.

**Source-verified trace (S).**
- `engine/greenhouse-climate.ts#scoutGreenhouse` (`:410-451`): requires ≥3 days since last scout, draws `uniform(seed,'imagery',day,'sticky:'+fieldId,0)`, count = `min(MAX_STICKY_COUNT=40, floor(noise*40*(0.5 + degreeHours/600)))`, charges `GREENHOUSE_SCOUT_COST_CENTS=1000` via `chargeGreenhouseEnergy` and stamps `stickyCount`/`lastScout*`.
- `#releaseGreenhouseBeneficials` (`:454-471`) increments `beneficialReleases` up to `MAX_BENEFICIAL_RELEASES_PER_FIELD`; `tools/registry/greenhouse.ts:125-185` first validates `beneficialId` against `isBeneficialId`, checks the organism's `targetPestIds` against `cropRelevantPestIds(cropId)` (rejects `INCOMPATIBLE_BENEFICIAL`), and optionally consumes a persisted beneficial input `lotId` via `releaseBeneficials` (`engine/beneficials.ts`).
- Disease suppression is real: each release subtracts 0.15 from the humidity factor, capped 0.5, floored at 1 (`greenhouse-climate.ts:201-207`); runtime 85% RH: 1.35 → 1.05 with 2 releases.
- `greenhouseAlerts:570-578` raises a `greenhouse:pest:<field>` alert with `enablingTool:'manage_greenhouse action=beneficials'` when sticky ≥ 20; `manage_greenhouse status` sets `nextTool` accordingly (`registry/greenhouse.ts:214-223`).

**Runtime probe (R).** Disease factor with/without releases probe-confirmed above.

**What works / gaps.** All three sub-checks pass. Gap: `scoutGreenhouse` returns `costCents:0` when cash is short but still updates `stickyCount`, so a broke farm gets a free scout — same fail-open as night energy (stage 2).

**Fix.** Reject `INSUFFICIENT_FUNDS` in `scoutGreenhouse` when the charge cannot be posted, instead of silently continuing (Low: `engine/greenhouse-climate.ts:434-450`).
