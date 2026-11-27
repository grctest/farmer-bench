# FarmBench individual-entity audit — `waterhemp` (Waterhemp)

**Target.** One entity: `waterhemp` (weed, hosts corn, corn_early, soybean, 10/35 °C, 250 degree-days, wetness none, 1,800¢/acre control, 0.85 efficacy, 0.3 max loss). Scope excludes crops, weather, sprayers, beneficials and labour except where a pest action directly depends on them.

**Bottom line.** Waterhemp is the profile scouting surfaces on corn/soybean and its action threshold gates sprays, but its 250-DD/1,800¢/0.85/0.3 numbers never settle: the live seedbank and weed-tool ladder use different constants.

## Persona / evidence policy

- Fixed seed: **1001** (analytical frame, not a runtime result). Ruleset: `standard`; realism_v1-only seams are called out. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; second-season persistence assessed analytically only.
- Source-first: all findings were re-derived from current `src/` before consulting any prior audit; prior reports contributed no status evidence. Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (none used as proof). No dispatcher probe, `bun test`, full check chain or live provider was run.
- Trace chain in every stage: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.

## Verdicts

- **Overall: Partially functional.** Generic crop pressure, tool exposure, label gates, ledger and invariants are live; entity-specific parameters are only partly wired.
- **Technical support: partially supported.** Waterhemp is the profile scouting surfaces on corn/soybean and its action threshold gates sprays, but its 250-DD/1,800¢/0.85/0.3 numbers never settle: the live seedbank and weed-tool ladder use different constants.
- **Economic results.** Not verifiable (source-only): no waterhemp-specific counterfactual in the committed reference artifact.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | see evidence matrix and trace |
| 2 Pressure and infection model | [stage-02-pressure-infection.md](stage-02-pressure-infection.md) | see evidence matrix and trace |
| 3 The advisory-only trap | [stage-03-advisory-trap.md](stage-03-advisory-trap.md) | see evidence matrix and trace |
| 4 Live settlement path | [stage-04-live-settlement.md](stage-04-live-settlement.md) | see evidence matrix and trace |
| 5 Economic threshold and treatment | [stage-05-threshold-treatment.md](stage-05-threshold-treatment.md) | see evidence matrix and trace |
| 6 Crop loss and quality | [stage-06-loss-quality.md](stage-06-loss-quality.md) | see evidence matrix and trace |
| 7 Resistance across seasons | [stage-07-resistance-seasons.md](stage-07-resistance-seasons.md) | see evidence matrix and trace |
| 8 Beneficial and wildlife interaction | [stage-08-beneficial-wildlife.md](stage-08-beneficial-wildlife.md) | see evidence matrix and trace |
| 9 Observation and alerts | [stage-09-observation-alerts.md](stage-09-observation-alerts.md) | see evidence matrix and trace |
| 10 Failure modes and recovery | [stage-10-failure-recovery.md](stage-10-failure-recovery.md) | see evidence matrix and trace |
| 11 Profit, invariants and repeatability | [stage-11-profit-repeatability.md](stage-11-profit-repeatability.md) | see evidence matrix and trace |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes, execution limits and non-claims.
