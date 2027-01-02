# Prompt: waterhemp (FarmBench individual-entity audit)

Static, source-first audit of the `waterhemp` entity for `prompts/plan-prompt/pest-08-waterhemp.md`, re-derived on 2026-12-29 from the current tree.

## Overall verdict

**Fully functional (source-verified, with the documented advisory-only degree-day band)**

Post-implementation status (2026-01-02): every flagged defect is now implemented
and covered by `tests/unit/entity-readiness/pests-waterhemp.test.ts` (13 tests).
See the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md). Original audit text retained
below.

Original audit verdict:
**Partially functional** (source-only; no fixed-seed dispatcher probe was executed).

- **Technical support:** the core waterhemp loop is wired end-to-end in current source — profile identity, seeded bounded pressure, live crop quality/yield/seedbank, per-mode resistance, economic threshold, the 1,800¢/acre chemical charge, spray booking gates, observation and invariants. It is not "fully functional" because material gaps remain: the 10/35 °C degree-day band is advisory-only (documented V-03), the threshold alert selects the crop's first profile instead of the scouted one (waterhemp is reported as corn rootworm / soybean aphid), no beneficial release can target a weed, invalid mechanical-tool choices are only refused at completion (and then damage the stand), and `pestDailyGrowth` has zero callers.
- **Economic result:** not established. Source arithmetic shows treatment pays at full pressure (corn: 25,806¢/acre preventable vs 1,800¢/acre cost; soybean: 20,527.5¢/acre vs 1,800¢/acre), but no fixed-seed 365-day production run was performed; no claim of entity profitability is made.

## Recorded lane (planned probe configuration)

- Seed: `waterhemp-audit-2026` (fixed; not executed in this pass)
- Ruleset: `standard`
- Opening scenario: catalog starting state via `buildStartingState` (single starting lease, default field `F-001`), corn / corn_early / soybean
- Horizon: 730 days (two 365-day seasons)
- Evidence classes used: `source-verified` (current source read), `source-arithmetic` (derived from current source constants), `historical` (prior report only, not relied on)
- Not used: `runtime-probed` (no dispatcher run); `committed-artifact` used only as a pointer, never as proof of current behaviour

## Stage index

| Stage | Result (source) |
|---|---|
| [1. Identity and profile](stage-01-identity-and-profile.md) | Fully wired |
| [2. Pressure and infection model](stage-02-pressure-and-infection-model.md) | Partially wired (band advisory) |
| [3. The advisory-only trap](stage-03-advisory-only-separation.md) | Correctly separated, one dead helper |
| [4. Live settlement path](stage-04-live-settlement-path.md) | Live quality/yield path present |
| [5. Economic threshold and treatment](stage-05-economic-threshold-and-treatment.md) | Fully wired |
| [6. Crop loss and quality](stage-06-crop-loss-and-quality.md) | Partially wired at harvest booking |
| [7. Resistance across seasons](stage-07-resistance-across-seasons.md) | Fully wired |
| [8. Beneficial and wildlife interaction](stage-08-beneficial-and-wildlife-interaction.md) | Partially wired |
| [9. Observation and alerts](stage-09-observation-and-alerts.md) | Partially wired |
| [10. Failure modes and recovery](stage-10-failure-modes-and-recovery.md) | Partially wired |
| [11. Profit, invariants and repeatability](stage-11-profit-invariants-and-repeatability.md) | Invariants wired; economics unprobed |

Also see: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) · [stages.md](stages.md)

## Method notes

- Read `lat.md/` design docs (non-test), `README.md`, `CHANGELOG.md`, then traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- All material claims below are `source-verified` unless explicitly marked otherwise. No `runtime-probed` claim is made.
- No source, test, catalog, config or `lat.md/` file was modified by this audit.
