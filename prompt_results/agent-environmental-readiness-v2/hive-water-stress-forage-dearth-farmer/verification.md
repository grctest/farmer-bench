# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/weather.md`, `lat.md/enterprise-economics.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| Water reserve is persisted colony state | Yes: `ColonyState.waterL` |
| `consumeColonyWater` debits per tick | Yes: 1 L, bounded at zero |
| Reserve is consumed by the Night/apiary tick | Yes: `createApiarySystem` runs in the system set |
| Stress factor reaches nectar gain | Yes: `nectarFactor` x `nectarFlow` -> honeyKg |
| Health stress has net effect | No, cancelled by +1/tick recovery (HWS-01) |
| Implicit reserve consistent across consume/refill/status | No (HWS-02) |
| Refill costs cash | Yes: 2 cents/L posted to utilities/cash |
| Refill is idempotent | Yes per once key; repeatable with a new `actionId` |
| Refill charges only delivered water | No (HWS-03) |
| Water demand responds to heat/drought | No (HWS-04) |
| Water stress is visible to the agent | Yes: `waterL`, `waterStressed`, enabling tool |
| Dearth floor visible | Partially: dearth boolean after grace, no floor value |
| Hot-dry vs watered counterfactual exists | No (HWS-06) |
| Stress reaches honey value/NAV | Yes: honeyKg valued in `computeNav`, grade from health |

## Not verified

- Exact honey kilogram and cash delta of watered versus unwatered arms.
- Whether a real 365-day apiary under hot dry conditions stays profitable with 2 cents/L
  water; not re-probed.
- Any end-to-end claim about `manage_bees action=water` in a live run.
