# Stage 3 - Ration discipline

Goal: `evaluateRation` and `rationSwitchPenalty` enforce component completeness and switch loss across the documented transition days.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `mix_tmr` and `manage_livestock feed` with `components`, `bunkCmPerHead`, `transitionDays` | committed-artifact |
| Reachable | pass | needs feed inventory and a herd |
| Executed | pass | `evaluateRation` scores a mix against phase needs; `rationSwitchPenalty` runs in `livestock-husbandry.ts:363` and observation `:4101` | source-verified (callers) |
| Effective | **partial** | (a) the expected phase is `cattlePhaseForAgeDays(herd.daysSinceBirth)` (`livestock-husbandry.ts:346`), so a purchased feeder is scored against the cow-calf age curve until its age crosses the finishing band; (b) `registry-livestock.ts:692-699` reads `transitionDays` from the caller and treats a change as non-abrupt when `transitionDays >= 7`, so a caller can suppress the switch penalty. | source-verified |
| Observable / recoverable | pass | penalty readout in observation | committed-artifact |
| Settled / durable | pass | ration records persist | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#rationSwitchPenalty` (444), `#cattlePhaseForAgeDays` (135); `src/farmbench/engine/livestock-husbandry.ts:346,363`; `src/farmbench/tools/livestock/registry-livestock.ts:692-699`.

## Findings

- **FL-01 (Medium)** finishing ration is scored on the cow-calf age curve.
- **FL-02 (Medium)** caller `transitionDays` suppresses the switch penalty.
- See `findings-and-fixes.md`.
