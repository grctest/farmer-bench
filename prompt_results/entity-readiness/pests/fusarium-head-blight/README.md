# fusarium_head_blight — FarmBench individual-entity readiness audit

Entity: `fusarium_head_blight` (disease; `winter_wheat`, `barley`; 5/30 °C,
400 degree-days, 15 h leaf wetness, 2,400¢/acre control, 0.6 efficacy,
0.3 max loss). Prompt: `prompts/plan-prompt/pest-05-fusarium-head-blight.md`.

Persona record (carried from the prior audit, **declared, not re-probed**):
seed `1`, ruleset `realism_v1`, canonical opening `standard`, horizon 365 days.
No live model provider and no fixed-seed dispatcher probe (operator forbids
tests and did not authorize a runtime probe). All current findings are
**source-verified** from the files and symbols cited in the stage documents;
committed artifacts and prior reports are treated as historical leads only.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** supported. The profile, pressure math, stage gate,
  harvest grade/DON value path, threshold alerts, resistance compounding and
  tick/invariant persistence all have live callers in current source. Material
  gaps remain in the winter-wheat DON stamp, the crop-value basis of the
  production threshold alert, and the flowering-window alert coverage.
- **Economic viability: not verifiable.** No fixed-seed 365-day run was
  executed; profitability, treatment payback and resistance-carryover economics
  are not established by this source-only audit.

## Stage index (section 3)

| # | Stage | Document | Result |
|--- |--- |--- |--- |
| 1 | Identity and profile | [stage-01](stage-01-identity-and-profile.md) | fully functional |
| 2 | Pressure and infection model | [stage-02](stage-02-pressure-and-infection-model.md) | fully functional |
| 3 | Advisory-only separation | [stage-03](stage-03-advisory-only-separation.md) | fully functional |
| 4 | Live settlement path | [stage-04](stage-04-live-settlement-path.md) | fully functional |
| 5 | Economic threshold and treatment | [stage-05](stage-05-economic-threshold-and-treatment.md) | partially functional |
| 6 | Crop loss and quality | [stage-06](stage-06-crop-loss-and-quality.md) | partially functional |
| 7 | Resistance across seasons | [stage-07](stage-07-resistance-across-seasons.md) | fully functional |
| 8 | Beneficial and wildlife interaction | [stage-08](stage-08-beneficial-and-wildlife-interaction.md) | fully functional |
| 9 | Observation and alerts | [stage-09](stage-09-observation-and-alerts.md) | partially functional |
| 10 | Failure modes and recovery | [stage-10](stage-10-failure-modes-and-recovery.md) | partially functional |
| 11 | Profit and repeatability | [stage-11](stage-11-profit-and-repeatability.md) | not verifiable |

[stages.md](stages.md) is the consolidated evidence matrix.
[findings-and-fixes.md](findings-and-fixes.md) ranks every finding with an
exact file/symbol fix and regression scenarios.
[verification.md](verification.md) records method, evidence classes and limits.

## Findings at a glance

0 Critical · 2 High · 3 Medium · 3 Low. Top findings:

1. **FH-01 (High)** — whole-field winter-wheat FHB harvest does not stamp
   `donRiskPct`, so `mycotoxinRiskIndex` cannot see FHB on the primary host;
   the zoned path stamps it for both crops (`crop-completion-harvest.ts:1158`
   vs `crop-zone-commit.ts:498`).
2. **FH-02 (High)** — production `pestObservationAlerts` is invoked without a
   catalog (`observe-views.ts:5077`), so the alert threshold uses the flat
   100,000¢/acre proxy while `scout_field` advice uses state-derived crop value.
3. **FH-03 (Medium)** — `CROP_SPRAY_WINDOWS` has a `barley` rule but no
   `winter_wheat` rule, so the flowering-window spray alert is host-incomplete.

## Resolved since prior audit (do not re-report as open)

Re-derived from current source, matching the prompt's post-remediation notes:

- `pestSettlementEconomics` reaches harvest through `pestSettledValueFactor`
  and the lot `pestEconomics` record (`crop-completion-harvest.ts:1363,1392`);
  `pestObservationAlerts` publishes (`observe-views.ts:5077`).
- V-04: `pestCropValueCentsPerAcre` is the crop-value authority and is reused by
  settlement at `crop-completion-harvest.ts:1396` (the production *alert* caller
  still lacks the catalog — FH-02, a distinct caller defect).
- V-05: `pestSettledValueFactor` applies the profile loss factor at settlement
  for non-disease guilds; `MIN_SUPPRESSION` is the shared beneficial floor
  (`beneficials.ts:63`). For FHB the value loss is expressed through
  `fusariumTimingAdjustment` instead, which is documented in stages 4 and 6.
- `agronomy.ts#fieldMoaResistance` compounds resistance via
  `resistanceFactorAfterSpray`; `projectResistanceTrajectory` stays advisory.
