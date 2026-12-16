# Stage 2 - Acquisition

Goal: `buy_livestock` feeds canonical `layer`/`broiler` herds inside housing caps; feed and bedding are ordered with delivery; reserves are visible.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_livestock` is one livestock-domain entry (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`); `order_input` in `inputsToolEntries` | source-verified |
| Reachable | pass | livestock tools are herd/domain gated; `buy_livestock` applies per-species `HERD_HOUSING_CAPS` (layer 1500, broiler 2500) and a three-day feed/water reserve (lat.md tool-plumbing#Livestock sales and processing) | committed-artifact |
| Executed | pass | handler books cash, creates/increments herd, stamps starter reserves | source-verified (symbol), not re-probed |
| Effective | pass | cap and reserve math are engine-owned; caller cannot raise `HERD_HOUSING_CAPS` | source-verified (`src/farmbench/engine/livestock-constants.ts:51-53`) |
| Observable / recoverable | pass | `get_herd_status` shows head, feed, product units, capacity and care reasons; `pendingInputs` lists paid-but-undelivered input orders (lat.md tools#Observations) | committed-artifact |
| Settled / durable | pass | purchase posts through the ledger once; herd head is persisted state guarded by `assertStateInvariants` | committed-artifact |

## Trace

- Public tool/action: `buy_livestock` (species, head, housing), `order_input` (feed, bedding).
- Registration: `registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`.
- Engine mutation: herd head/value, starter feed and water reserve, cash debit.
- Night caller: input delivery at the morning tick of `dueDay` (`inputDeliveryEtaTick`, lat.md marketing-channels).
- Persisted state: `state.livestock`, `state.inventory`, scheduled `input_delivery` items.
- Invariants: herd caps from `HERD_HOUSING_CAPS`; non-negative reserves in `assertLivestock`.
- Observation/alert: `SEED_INVENTORY_SHORTAGE`-style shortage alerts for seed only; feed shortage shows through herd sufficiency reads.
- Ledger/NAV: cash debit, inventory asset; herd value enters NAV.

## Findings

None confirmed. The species cap is duplicated between engine and buy-side registry (documented in lat.md livestock#Herds as an intentional cycle-avoidance), so drift is possible but `divergentHerdCapacitySpecies` exists as an assertion surface.
