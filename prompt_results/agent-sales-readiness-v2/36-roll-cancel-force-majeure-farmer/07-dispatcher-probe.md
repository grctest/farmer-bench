# 07 — Dispatcher probe

**Question:** call all three tools under `--seed 1` and confirm each mutates state or posts a payable.

## Verdict

**Passed with one blocker — each tool mutates state or posts a payable, but the roll tool only runs after supplying an unrelated dummy argument.**

## How the probe runs

`bun prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer/run/probe-roll-cancel.ts`

- `createRun({ seed: '1' })` and `createSession`.
- Clock advanced through `endPhase` on the real `markets` system (the only caller of `settleDueForwardContracts`) for day 365 evening (tick 1458), `validate:false` (the same convention as the 34/35 seed-1 probes).
- All agent actions go through `invokeTool` with `roundsUsed` reset per call.

## Results


| Stage | Call | Observed |
|---|---|---|
| Orientation | `get_contract_terms`, `get_force_majeure`, `get_market_standing`, `get_observation` | All `OK`; fee bands and claim status present on `get_contract_terms`, but no open contracts in the observation (`### 1`, `### 2a0`) |
| Caller price rejection | `sign_marketing_contract {priceCents: 9999}` | `VALIDATION_ERROR` ("prices are engine-set") (`### 2b`) |
| Sign | 3 × `sign_marketing_contract` forward, 100 bu @ 517c, delivery 200/210/300 | `OK`, ids `FWD-0-120-0001..0003` (`### 2`) |
| **Roll (natural)** | `roll_forward_contract {contractId, deliveryDay: 240}` | **`VALIDATION_ERROR`** — schema requires `positionId`/`position` (`### 3a`) |
| **Roll (workaround)** | `roll_forward_contract {contractId, positionId, deliveryDay: 240}` | `OK`, fee 400c, price 517→495, day 210→240, cash −400 (`### 3b`) |
| Roll fee override | `roll_forward_contract {..., feeCentsPerUnit: 3}` | `OK`, fee 300c (band min), cash −300 (`### 3c`) |
| **Cancel** | `cancel_forward_contract {contractId}` | `OK`, buyback `max(517, 495+15)=517`, fee 1250c, status `cancelled`, cash −1250 (`### 4`) |
| Cancel fee override | `cancel_forward_contract {contractId, cancelFeeCents: 10}` | `OK`, override out-of-band → published 1250c charged, cash −1250 (`### 4b`) |
| **Force majeure (no evidence)** | `claim_force_majeure {contractId, filed:true, inspectorSignoff:true, weatherRecord:true}` | **`CLAIM_DENIED`**, booleans in `ignoredArgs`, contract stays `open` (`### 5a`) |
| File evidence | `file_force_majeure {evidence}` after a non-trafficable field | `OK`, `zeroTicks:4`, `windowTicks:4`, `status:'ACT_OF_GOD'` (`### 5c`) |
| **Force majeure (granted)** | `claim_force_majeure {contractId}` | `OK`, `ACT_OF_GOD`, contract `relieved` (`### 5d`) |
| Relief settlement | advance to delivery day | `reconciliationCents: 1250`, cash −1250, ledger onceKey `FORCE-MAJEURE-RECON:FWD-0-120-0003`, status `settled` (`### 6`) |
| Season end | day 365 | cash `9,951,850c`, NAV `22,197,550c`, 0 thrown errors (`### 7`) |

## What this confirms

- Roll, cancel and force-majeure **do** mutate state and post real cash entries; none is notice-only or advisory-only.
- All three write distinct persisted state: roll re-prices the contract, cancel moves it to `cancelled` with zero settlement fields, relief moves it to `relieved` and later `settled` with `reconciliationCents`.
- The caller cannot price a contract (signing) or a roll/cancel buyback (engine-derived spot).
- The one blocking defect is the `roll_forward_contract` required-arg group (finding F-01).

## What is broken or missing for an AI agent

- The natural roll call fails validation before the handler runs (see [04-roll.md](04-roll.md)).
- The probe needed a fixture (one field `trafficable: false`) to reach `file_force_majeure`; under the fast contract-only clock the agronomy system does not tick, so a real year of trafficability must be produced by the full system set. This is not a product defect by itself, but it means a contract-only runner cannot file force majeure without a real agronomy tick.

## Evidence classes

- `runtime-probed`: all rows above (`run/probe-roll-cancel.output.txt`).
- `source-verified`: the tools and helpers listed in [verification.md](verification.md).
