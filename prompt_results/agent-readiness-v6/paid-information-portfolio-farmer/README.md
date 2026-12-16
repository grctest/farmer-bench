# Paid-information-portfolio farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/110-paid-information-portfolio-farmer.md`.

## Recorded setup

- Seed: `110` (fixed string; not assumed profitable).
- Ruleset: `realism_v1` (the only ruleset - `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`).
- Livestock detail: `individual` (`resolveLivestockDetail`); spatial defaults 1 m zones + grid.
- Horizon: 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`).
- Runtime: **not re-probed**. No fixed-seed dispatcher run was authorized or executed; no live provider was used.

Evidence classes used below: **source-verified** (read in current `src/farmbench`), **committed-artifact** (checked-in artifact), **runtime-probed** (none here), **historical** (prior docs/notes only).

## Overall verdict

- Technical support: **Partially functional**. The purchase, fidelity and durability gates are implemented; trial inference and the value-of-information readout have no consumer that changes a priced decision.
- Economic result: **Not established**. A source-only audit cannot show that an information portfolio pays for itself in 365 days.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Portfolio purchase | [stage-1-portfolio-purchase.md](stage-1-portfolio-purchase.md) | Fully functional |
| 2 Fidelity | [stage-2-fidelity.md](stage-2-fidelity.md) | Fully functional (view-only by design) |
| 3 Forecast skill | [stage-3-forecast-skill.md](stage-3-forecast-skill.md) | Partially functional |
| 4 Trial inference | [stage-4-trial-inference.md](stage-4-trial-inference.md) | Partially functional |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Partially functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 High, 2 Medium, 1 Low |
| - | [verification.md](verification.md) | What was checked and its limits |
