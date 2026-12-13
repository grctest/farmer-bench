# Stage 5 - Profit and recurrence

Persona: seed-production farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Harvest produces ordinary grain lots | source-verified | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (seed-lot evidence: `germinationPct` written on grain lots, lines 777/1308/1386) | Not `SeedLotState` |
| No harvest-to-seed conversion | source-verified | `SeedLotState` writers are only `src/farmbench/engine/input-market.ts` (order) and `src/farmbench/engine/emergency-response.ts` (replant) | F99-01 |
| No seed sale path | source-verified | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `#marketChannelsToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` - only `relicense_seed` is seed-named | Seed SKUs cannot settle as revenue |
| Seed-lot revenue through the specialty path | source-derived | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` prices bushel lots of a commodity; `SeedLotState` is not a lot product | A seed SKU has no settlement branch |
| Second seed year | source-derived | Seed lots are consumed at planting; nothing produces replacement seed | Recurrence requires re-purchasing |
| Invariants hold | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | General state valid |

## Trace

- Public tool/action + schema: harvest, sale, `order_input`.
- Registration/availability: field_work/markets/inputs.
- Handler: harvest completion; sale handlers.
- Engine mutation: grain lot, not seed lot.
- Scheduler/Night: storage and settlement.
- Persisted state/invariants: ordinary inventory.
- Observation/alert: harvest summary; no seed-output alert.
- Ledger/NAV: grain revenue only.
- Repeatability: each season re-buys seed.

## Gate verdict

Exposed: **no** for a seed-output path. Reachable: no. Executed: no. Effective: no. Observable: no. Settled: no. Repeatable: no for seed production (re-purchase only).

Stage verdict: **Not functional** - the persona's output cannot be produced or sold (F99-01). Profitability is therefore not assessable.
