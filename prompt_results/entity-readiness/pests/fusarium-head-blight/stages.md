# fusarium_head_blight — consolidated stage evidence matrix

Evidence class for every row below is **source-verified** (current file + symbol
read). No runtime probe was performed. Gate key: E = Exposed, R = Reachable,
X = Executed, F = Effective, O = Observable/recoverable, S = Settled/durable,
P = Repeatable/economical.

| # | Stage | E | R | X | F | O | S | P | Verdict | Link |
|--- |--- |--- |--- |--- |--- |--- |--- |--- |--- |--- |
| 1 | Identity and profile | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional | [stage-01](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional | [stage-02](stage-02-pressure-and-infection-model.md) |
| 3 | Advisory-only separation | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional | [stage-03](stage-03-advisory-only-separation.md) |
| 4 | Live settlement path | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional | [stage-04](stage-04-live-settlement-path.md) |
| 5 | Economic threshold and treatment | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | partially functional (FH-05, FH-06) | [stage-05](stage-05-economic-threshold-and-treatment.md) |
| 6 | Crop loss and quality | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | partially functional (FH-01) | [stage-06](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional | [stage-07](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | fully functional (FH-08, Low) | [stage-08](stage-08-beneficial-and-wildlife-interaction.md) |
| 9 | Observation and alerts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | partially functional (FH-02, FH-03, FH-04) | [stage-09](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — | partially functional (FH-06) | [stage-10](stage-10-failure-modes-and-recovery.md) |
| 11 | Profit and repeatability | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ? | not verifiable (FH-07) | [stage-11](stage-11-profit-and-repeatability.md) |

`P` is deliberately `?` for stage 11: a fixed-seed dispatcher probe was not
authorized, so no 365-day terminal-state run is claimed. The `—` entries for
other stages mean the repeatability gate is scoped to stage 11 only by the
prompt's structure.

## Cross-cutting source anchors

- Registry: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  `#TOOL_BY_NAME` (duplicate throws), `#providerVisibleTools`,
  `#exportToolSchemas`, `#availableToolsForState`.
- Dispatch: `src/farmbench/runner/dispatcher.ts#invokeTool`,
  `#invokeToolCore`, `#normalizeToolArgKeys`;
  `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
- Tick/settlement: `src/farmbench/engine/tick.ts#runTick` (16 systems,
  agronomy before finance/scoring/observation),
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
  `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Pest authority: `src/farmbench/engine/pests.ts#PEST_PROFILES`,
  `#profileForCropState`, `#diseaseInfectionPressure`,
  `#pestSettlementEconomics`, `#pestObservationAlerts`,
  `#CROP_SPRAY_WINDOWS`.
