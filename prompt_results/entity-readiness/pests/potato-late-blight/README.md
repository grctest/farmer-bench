# `potato_late_blight` — FarmBench individual-entity readiness audit

Entity: the `potato_late_blight` disease (7.2/29 °C band, 320 degree-days, 10 h leaf wetness, 4,200¢/acre control, 0.7 efficacy, 0.5 max loss) on host crop potato.
Prompt: `prompts/plan-prompt/pest-06-potato-late-blight.md`.
Re-run: current-source audit; prior report in this folder treated as a historical lead only.

## Persona / configuration record

| Field | Value |
|---|---|
| Seed | `1` (fixed, declared; used for source-derived determinism claims only) |
| Ruleset | `realism_v1` (the sole ruleset resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (catalog opening state; field_work domain present) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Runtime probe | **Not re-probed.** Fixed-seed dispatcher probe skipped (no operator authorization). No `bun test`, no check chain, no live model/provider call. |

All material claims below are **source-verified** against the current tree unless explicitly labelled **committed-artifact**, **historical**, or **runtime-probed** (none). Source-derived arithmetic is used only to prove structural facts/impossibilities, never to assert runtime success.

## Verdict

- **Overall: Partially functional**
- **Technical support:** The identity, first-match path, seeded pressure, harvest settlement, grade/value loss, label-gated treatment, resistance compounding, alerts and invariant coverage are live and source-verified. Two material gaps remain: the advertised 7.2/29 °C / 320-DD / 10 h degree-day band is advisory-only (the persisted blight pressure uses a separate provisional curve), and no beneficial organism targets potato late blight, so the beneficial-release lever is dead for this entity.
- **Economic viability: Not established.** No fixed-seed 365-day blight season was executed; technical support and profitability are reported separately.

## Stage index (section 3)

Each stage has its own document with an evidence matrix and the complete call trace.

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity and profile | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | fully functional |
| 2 | Pressure and infection model | [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) | partially functional |
| 3 | Advisory-only separation | [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md) | fully functional |
| 4 | Live settlement path | [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) | fully functional |
| 5 | Economic threshold and treatment | [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) | fully functional |
| 6 | Crop loss and quality | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) | fully functional |
| 7 | Resistance across seasons | [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) | fully functional |
| 8 | Beneficial and wildlife interaction | [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) | partially functional |
| 9 | Observation and alerts | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | fully functional |
| 10 | Failure modes and recovery | [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) | fully functional |
| 11 | Profit, invariants and repeatability | [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings summary

| ID | Severity | Summary |
|---|---|---|
| PLB-01 | Medium | Advertised 7.2/29 °C, 320-DD, 10 h degree-day profile is advisory-only; live persisted blight pressure uses a separate provisional 10–30 °C curve with no degree-day threshold. |
| PLB-02 | Medium | No beneficial profile targets `potato_late_blight`; `beneficialTargetsCrop` refuses every release on potato, so the documented beneficial-release lever is unavailable for this entity. |
| PLB-03 | Low | Blight magnitudes are provisional plan estimates (profile and crop economics tagged `estimate`/`low`); not exposed as provisional in the blight readouts. |
| PLB-04 | Low | No fixed-seed potato-late-blight protectant-spray economics lane; profitability of the 4,200¢/acre spray is unmeasured. |

## Resolved since prior audit (do not re-report as open)

Source-verified in the current tree; these correct the stale "all helpers advisory-only" premise:

- `pestSettlementEconomics` (`engine/pests.ts#820`) reaches harvest settlement via `engine/crop-completion-harvest.ts#1392` and is persisted on the lot as `pestEconomics` (`:1580`).
- `pestObservationAlerts` (`engine/pests.ts#735`) publishes through `engine/observe-views.ts#5077`.
- `engine/agronomy.ts#fieldMoaResistance` (`:623`) compounds resistance through `application-constraints.ts#resistanceFactorAfterSpray` (`:1785`) from completed work orders; the `projectResistanceTrajectory` projection itself remains advisory.
- **V-04 (resolved):** alert crop value derives from `pestCropValueCentsPerAcre` and is reused by settlement at `crop-completion-harvest.ts:1396`. Residual plumbing caveat noted in `verification.md` (not re-ranked as open).
- **V-05 (resolved):** `pestSettledValueFactor` (`pests.ts#713`) applies the profile loss factor for settled weed/insect profiles; `MIN_SUPPRESSION` (`beneficials.ts#63`) is the shared beneficial-suppression floor.

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.potato_late_blight` (`:427`): potato, 7.2/29 °C, 320 DD, 10 h wetness, 4,200¢/acre, 0.7 efficacy, 0.5 max loss, stages `vegetative|flowering|grain_fill`.
- `pests.ts#profileForCropState` (`:517`) is the single settlement authority: skips provisional profiles, honours `susceptibleStages`, uses insertion order as deterministic tie-break. Late blight precedes `potato_pvy`/`potato_blackleg` (`:445`, `:460`), which are `provisional: true`.
- `crop-quality.ts#potatoBlightPressure` (`:65`) / `#potatoBlightQuality` (`:109`) and `crop-completion.ts#potatoBlightProtectantWindow` (`:1330`) / `crop-quality.ts#potatoBlightTimingAdjustment` (`:2038`) price the live potato loss.
