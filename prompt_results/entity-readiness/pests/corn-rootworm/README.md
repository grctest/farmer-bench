# corn_rootworm entity audit

Entity: `corn_rootworm` (`src/farmbench/engine/pests.ts:349-362`) - insect, hosts corn/corn_early, 10/30 °C, 550 degree-days, no leaf-wetness requirement, action 0.2, 2,600 c/acre control, 0.75 efficacy, 0.25 max loss, susceptible stages emergence/vegetative.

## Fixed evidence setup

- Seed `42`, current ruleset (`realism_v1`), opening scenario "standard diversified farm" (corn block), horizon 365 days.
- Evidence classes: source-verified, committed-artifact, historical, runtime-probed (none).
- Runtime behaviour **not re-probed**: no dispatcher probe was authorized, no app or model provider was run, no test suite was executed. See `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The profile, seeded live pressure (`advancePestPressure` through `pestPressureComponents`), the quality floor, beneficial suppression, same-mode resistance, the threshold alert and the spray label gates are source-verified live. Defects: the harvest settlement prices the rootworm profile against *disease* pressure (Medium); advisory degree-day helpers are correctly advisory but the alert collapses guilds (Low); the profile treatment cost is advisory rather than the ledger charge (Low).
- **Economic result: Not established.** No fixed-seed season was run. Source arithmetic shows the 0.25 max-loss floor, not the degree-day band, dominates the rootworm quality effect; a spray at 2,600 c/acre must be paid from catalog product and application, not from the profile constant.

## Documents

- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-pressure-infection.md](stage-02-pressure-infection.md)
- [stage-03-advisory-only-trap.md](stage-03-advisory-only-trap.md)
- [stage-04-live-settlement.md](stage-04-live-settlement.md)
- [stage-05-threshold-treatment.md](stage-05-threshold-treatment.md)
- [stage-06-crop-loss-quality.md](stage-06-crop-loss-quality.md)
- [stage-07-resistance.md](stage-07-resistance.md)
- [stage-08-beneficial-wildlife.md](stage-08-beneficial-wildlife.md)
- [stage-09-observation-alerts.md](stage-09-observation-alerts.md)
- [stage-10-failure-recovery.md](stage-10-failure-recovery.md)
- [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 | High 0 | Medium 1 | Low 4
