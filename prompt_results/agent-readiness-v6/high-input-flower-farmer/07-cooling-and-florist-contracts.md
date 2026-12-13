# Stage 7 - Cooling and florist contracts

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Direct flower sale exists | source-verified | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`) | 18% headline premium, 2,400 bunches/day; cull -60%, 900/day |
| Caller price is rejected | source-verified | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `marketChannelsToolEntries` ignored-args echo | Engine quote is payable |
| Standing gates the sale | source-verified | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | Checked before pricing |
| Specialty contract tools exist | source-verified | `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`) | Registered |
| Florist contract programme exists | source-verified (absence) | `markets.json` has no flower specialty programme; flower outlets are `direct` channels | The "standing florist contract" premise is unimplemented |
| Collections settle receivables | source-verified | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | Live for contract receivables |
| Cooling is required and capacity-bounded | source-verified | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`, `#flowerCoolerCapacityGate` | `COOLING_REQUIRED`/`COOLER_FULL` |
| Held cooler setpoints cannot be forged | source-verified | `src/farmbench/tools/registry/storage.ts#holdFlowers` | Setpoint/grade/price args echoed as ignored |

## Trace

- Public tool/action + schema: `sell_direct`, `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_market_standing`, `settleDueCollections` (action under marketing contracts).
- Registration/availability: markets domain; specialty tools require a programme; flower lots only match flower channels.
- Handler: market-channels handler; specialty handlers.
- Engine mutation: inventory decrement, cash/receivables; standing deltas from delivery outcome.
- Scheduler/Night: collections settle on due dates.
- Persisted state/invariants: inventory, ledger, contracts, standing.
- Observation/alert: named deadlines include signed specialty deliveries (`src/farmbench/engine/observe-alerts.ts#namedDeadlines`).
- Ledger/NAV: one posting per sale; receivables on contracts.
- Repeatability: daily capacity.

## Gate verdict

Exposed: yes. Reachable: yes for direct sales. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: partially functional for this persona (source-verified): cooling and direct florist sales work, but there is no standing florist contract programme to sign, so the persona's contract leg is absent (F94-01).
