# waterhemp — FarmBench individual-entity readiness audit

Entity: the `waterhemp` weed (weed; `corn`, `corn_early`, `soybean`; 10/35 °C; 250 degree-days; 1,800¢/acre control; 0.85 efficacy; 0.30 max loss). Prompt: `prompts/plan-prompt/pest-08-waterhemp.md`.

This is a **re-audit of the current codebase** dated 2026-12-18. Prior files in this folder were treated as historical leads only and are superseded. No source, test, catalog, config or `lat.md/` file was modified.

## Persona (declared, not re-probed)

- Seed: `1` (fixed) · Ruleset: `realism_v1` · Opening scenario: canonical `standard` with host stands on corn/corn_early/soybean · Horizon: 365 days × 4 phases (1,460 ticks).
- **No** fixed-seed dispatcher probe, **no** tests/check chain, **no** live model provider (operator instruction). Runtime behavior was **not re-probed**; all findings are source-verified.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** waterhemp profile, seeded/bounded pressure, live per-tick crop-quality loss, state-priced weed-tool charges, seedbank persistence and same-mode resistance are source-live. The harvest settlement that is supposed to book the profile's published cost/efficacy is cross-wired to a disease-pressure scalar (**WH-01**, High), and weed/spray booking has no cash-affordability refusal (**WH-02**, Medium).
- **Economic viability: Not verifiable / not established.** No fixed-seed 365-day waterhemp season was executed; no treatment-cost-versus-yield-saved figure is claimed from generic reference profitability.

## Findings by severity

Critical **0** · High **1** · Medium **1** · Low **3**. See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regressions.

Top findings:

1. **WH-01 (High)** — `crop-completion-harvest.ts#pestSettledValueFactor`/`#pestSettlementEconomics` use `diseasePressure`, never weed pressure; waterhemp's 1,800¢/0.85/30% band never reaches lot-value settlement (or is applied to a disease number).
2. **WH-02 (Medium)** — no `INSUFFICIENT_FUNDS` preflight for `spray_field`/`start_work_order (operation:'weed')`; treatment can drive cash negative.
3. **WH-03 (Low)** — waterhemp's "blocking weed" seedbank helpers (`application-constraints.ts#weedSeedBankEntryAfterControl`) have no production caller; live seedbank control is species-agnostic.

## Stage index (section 3)

Gates: **E**xposed · **R**eachable · **X**ecuted · **F**effective · **O**bservable/recoverable · **S**ettled/durable · **P**repeatable/economical.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and profile | fully functional | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | fully functional (weed path has no wetness term by design) | [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) |
| 3 | Advisory-only separation | fully functional (documented gap, not a defect) | [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md) |
| 4 | Live settlement path | **partially functional** (WH-01) | [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) |
| 5 | Economic threshold and treatment | **partially functional** (WH-02) | [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) |
| 6 | Crop loss and quality | **partially functional** (WH-01) | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | fully functional | [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | fully functional (no beneficial targets weeds — expected) | [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) |
| 9 | Observation and alerts | **partially functional** (WH-04) | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | **partially functional** (WH-02) | [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) |
| 11 | Profit, invariants and repeatability | **Not verifiable** (WH-05 evidence gap) | [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.waterhemp` — 10/35 °C, 250 DD, 1,800¢/acre, 0.85, 0.30, corn/corn_early/soybean, no wetness threshold.
- `src/farmbench/engine/pests.ts#profileForCropState`, `#pestSettlementEconomics`, `#pestObservationAlerts`, `#economicThresholdPressure`.
- `src/farmbench/engine/agronomy.ts#pestPressureComponents`, `#fieldPestQuality`, `#fieldMoaResistance`, `#weedCompletionCharges`.
- `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS`, `#weedToolDecision`, `#weedPassChargeCents`, `#resistanceFactorAfterSpray`, `#carryoverPlantBackMet`.
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; `src/farmbench/engine/crop-completion-harvest.ts` harvest settlement (WH-01).

## Resolved since prior audit

The weed-ladder charge is priced and deduped (`agronomy.ts#weedChargeOrderTag`/`#ledgerRecordsWeedOrder`); carryover plant-back refusal is live (`tools/registry/field-work.ts:343` via `carryoverPlantBackMet`); resistance compounding is live through `application-constraints.ts#resistanceFactorAfterSpray` (`agronomy.ts:669,720`; `spatial-nutrients-spray-health.ts:860`). These are confirmed in current source and are **not** open findings. Advisory-only helpers (`projectResistanceTrajectory`, `pestDailyGrowth`, degree-day band) remain documented limitations (V-03), not defects.

## Evidence classes

Every material claim in the stage documents carries one of: **source-verified** (current file/symbol), **committed-artifact** (dated artifact; not used to prove current behavior), **runtime-probed** (none in this audit), **historical** (prior report lead only).
