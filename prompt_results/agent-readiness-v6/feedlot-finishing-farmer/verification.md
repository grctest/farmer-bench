# Verification - feedlot finishing farmer

## Checked this session (source-verified)

- `src/farmbench/engine/livestock-ration.ts:135` `cattlePhaseForAgeDays`, `:444-456` `rationSwitchPenalty`.
- `src/farmbench/engine/livestock-husbandry.ts:346,363` phase derivation and penalty caller.
- `src/farmbench/engine/observe-alerts.ts:4101` second penalty caller.
- `src/farmbench/tools/livestock/registry-livestock.ts:692-699` caller `transitionDays`.
- `src/farmbench/engine/livestock-constants.ts:51-53` housing caps.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No finishing 365-day run.
- Gain, sale-gate and no-calving stages traced from lat.md owners and named symbols.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.
