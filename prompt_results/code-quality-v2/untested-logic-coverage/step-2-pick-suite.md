# Step 2 — Pick the suite

Suite placement for the proposed tests, following `lat.md/testing.md` layout: [source-verified / committed-artifact]

| Gap | Suite | Why |
|---|---|---|
| `persistScoredRun` success + warn-only failure | `tests/unit/cli/` | pure logic with injected data dir; no live provider |
| `applyHarvestCompletion` precondition / stone-damage / posting order | `tests/unit/engine/` | fast state-machine logic; seed `'1'` |
| `invokeToolCore` six-guard order + idempotency non-recharge | `tests/unit/runner/` | deterministic session fixtures |
| `orchestrateSeason` input rejection | `tests/unit/season/` (extend existing suite) | pure validation before adapters resolve |

Property suites (`tests/property/`) remain for generated-input invariants already covered (`rng-calibration.test.ts`); live-provider checks stay opt-in under `tests/integration/`. No test may weaken or delete an existing assertion. [source-verified]
