# Consequence audit — pumpkin (`pumpkin`)

Scope: `pumpkin` stand (plant May 10–Jun 10, opt May 15–30; 1,100 GDD at 10/32 °C; `strong` pollination; hand-pick Oct 1–20), adjacent field stand, specialty/direct buyers (`processor`, `food_hub`, `direct_csa`), and the holding store (produce/cool holding, not a grain bin).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary |
| Realism variant | `realism_v1` only where zone/grid frost or humidity seams matter |
| Runtime probing | **Not re-probed** (no tests, lint, typecheck, `lat check`, probe or provider). |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audits not consulted).

## Overall verdict

**Partially functional.**

- Technical support: pumpkin has the deepest produce consequence chain of the annual crops audited here: unharvested carry-over marker, frost fruit injury, sub-10 °C chilling injury, holding-life loss, bruise grade, contract-gated sale and paid disposal, all with live callers. Remaining gaps are observation granularity (pollination/holding alerts) and cold-chain depth.
- Economic result: 25,000 lb/ac at 4¢/lb, but sale is contract-gated for `pumpkin` (`CONTRACT_SALE_STRICT_CROPS`): without an open buyer contract the sale is refused with `NO_CONTRACT` and `sign_forward_contract` as the enabling tool (`src/farmbench/engine/market-sale-paths.ts:118-132,1069-1072`). No budget was computed.

## Coverage caveats

- `lat.md` read once this session (core set); web-client/operator-dashboard/livestock docs not re-read.
- Holding-temperature and frost scenarios are source-derived, not executed.
