# Soybean aphid — FarmBench individual-entity audit

Static, source-first audit of the **`soybean_aphid`** insect pressure (8/30 °C degree-day band,
420 DD, 2,200¢/acre control cost, 0.8 efficacy, 0.2 max loss, soybean host) for
`prompts/plan-prompt/pest-02-soybean-aphid.md`.

- Audit date: 2026-12-29 (UTC)
- Method: source read of the current tree; no dispatcher run and no model provider.
- Evidence classes used: **source-verified** for every claim below; no **runtime-probed** claim.
- Seed / ruleset / opening scenario / horizon for any runtime evidence: **not run** (no operator
  authorization for a fixed-seed dispatcher probe). The persona's fixed-seed 365-day soybean season
  is described as source-derived arithmetic only.

## Current status (2027-01-02) — all findings enforced

**Fully functional.** All nine audit findings (F-01…F-09) are implemented in the current tree
and verified by `tests/unit/entity-readiness/pests-soybean-aphid.test.ts` (15/15 pass). The
harvest and zone-commit paths now price the settled aphid pressure on the profile's own band
(`settledPestPressure` stamped at Night), scouting attributes pressure per guild, a weather-washed
spray weakens the pest-quality reset, the susceptible-stage window is disclosed, the completion
charge no longer double-bills the purchased insecticide, the next-day forecast alert fires at the
accumulated degree-day scale, the threshold alert carries its numeric decision (`data`), the
degree-day advisory row is published, and whole-field/zone settlement share one authority.

- **Technical support:** full. Every gate in the audit evidence matrix now passes.
- **Economic result:** the advertised 20 % loss band is realisable (value factor
  1 − pressure × 0.2) and the ledger charges the published 2,200 ¢/acre once per sprayed acre
  (1,700 ¢ product + 500 ¢ application at 0.5 L/ac), so the 17.1 % economic threshold and the
  realised band agree. No fixed-seed 365-day dispatcher run was executed in this environment;
  the verification is source-level plus targeted tests.
- See the "Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md) for
  the per-finding evidence.

## Overall verdict (original audit, 2026-12-29)

**Partially functional.** *(Superseded by the current status above.)*

The entity is exposed, reachable and observable: the profile exists with the published numbers,
scouting and threshold alerts name it, a spray is gated and charged, beneficial suppression and
same-mode resistance are live, and aphid pressure reaches the persisted stand quality.

It is not fully functional because the authored profile loss band is **not settled for an
aphid-only soybean harvest**. The harvest and zone-commit `pestValueFactor` paths gate the
insect/weed band on the **disease** infection channel (`diseasePressure`), so an
`infectionPressure === 0` soybean season books `pestValueFactor = 1`; when the gate does fire the
pressure used is the disease pressure, not the aphid pressure. Aphid damage therefore reaches the
lot only through the daily `pestQuality` integral (season-weighted, capped near ~5–9 % yield), not
through the profile's 20 % band. A handful of smaller observability/economics gaps remain
(F-02…F-09).

- **Technical support:** partial. Profile, pressure, scouting, threshold alert, treatment charge,
  resistance carryover, beneficial suppression and harvest yield channel are implemented in live
  code; the harvest settlement channel is mis-wired (F-01).
- **Economic result:** not established. No fixed-seed 365-day run was executed, and the source
  arithmetic shows the advertised 20 % loss band cannot be realised, so the 17.1 % economic
  threshold (2,200¢ / (80,500¢ × 0.2 × 0.8)) and the realisable loss disagree (F-01, F-09).

## Report contents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [stages.md](stages.md)
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection.md](stage-02-pressure-and-infection.md)
- [stage-03-advisory-separation.md](stage-03-advisory-separation.md)
- [stage-04-live-settlement.md](stage-04-live-settlement.md)
- [stage-05-threshold-and-treatment.md](stage-05-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife.md](stage-08-beneficial-and-wildlife.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-and-recovery.md](stage-10-failure-and-recovery.md)
- [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md)

## Scope

Only the `soybean_aphid` pressure and its host crop soybean were audited. Crops, weather, sprayers,
beneficials and labour were inspected only where an aphid action depends on them.
The advisory-only helpers (`pestDegreeDayPressure`, `pestDailyGrowth`, `projectResistanceTrajectory`)
are documented as advisory-only and are not counted as settlement.

## Headline evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed — one profile, correct values, correct host/stage | Pass | source-verified |
| Reachable — `scout_field` / `spray_field` / `release_beneficials` registered once, phase/domain open | Pass | source-verified |
| Executed — seeded pressure, dispatcher normalization, Night quality write, charge once | Pass (with F-03) | source-verified |
| Effective — aphid loss hits the harvested lot at the profile band | **Fail** (F-01) | source-verified |
| Observable — scouting pressure, threshold alert, enabling tool | Pass (F-04/F-05/F-07) | source-verified |
| Settled — charge 2,200¢/acre once, resistance state pristine | Pass (F-09) | source-verified |
| Repeatable / economical | Not probed | source-derived arithmetic only |
