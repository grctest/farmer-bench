# Stage 3 — Minerals

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `manage_livestock action=minerals`, deficiency-recording aliases, inventory lots, quantity units and Night balancing really correct flags?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock` actions `minerals`/`mineral`/`mineral_supplement`/`supplement_minerals` and `set_mineral_deficiencies`/`set_deficiencies`/`record_deficiencies`; read-only `assess_mineral_status` (`src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`) |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts` (minerals branch around lines 681-870) → `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals` (line 238), `#setMineralDeficiencies` (line 272), `#mineralBalancingDose` (line 316), `#mineralBalanceReport` (line 348) |
| Night | `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick` (line 163) applied through the herd tick |
| Validation | deficiency flags validated against a published set; `quantityKg` must be positive; accepted products `mineral-mix`/`sheep-mineral` |
| Persisted state | `herd.minerals.inventoryKg`, `deficiencyFlags`, stamps |
| Observation/alert | `mineralStatus` in `get_herd_status`; `assess_mineral_status` read |
| Ledger/NAV | consumed inventory valued at lot cost; no minted value |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
Caller-reported deficiency flags are validated but remain an input to the model: the engine cannot diagnose a deficiency it was not told about. This is by design (`mineralStatus` derives from persisted flags), not a bypass of a state-derived gate.
