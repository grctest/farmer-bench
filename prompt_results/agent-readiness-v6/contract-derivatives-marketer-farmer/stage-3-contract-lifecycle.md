# Stage 3 — Living with contracts

`roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | registered in `marketChannelsToolEntries`/`marketsToolEntries`; `roll_forward_contract` appears in `REQUIRED_TOOL_ARGS` `src/farmbench/tools/registry.ts:363` |
| Reachable | Pass | source-verified | open position/contract required |
| Executed | Pass | source-verified | `contractRollOutcome` `marketing-contracts.ts:1480-1529`; `contractCancelOutcome` `:1546-1599` |
| Effective | Pass | source-verified | roll reprices from old/new prices; fee overrides accepted only inside `CONTRACT_FEE_BANDS` else `ignoredFeeOverride` (`:1501-1516,1569-1582`) |
| Observable | Pass | source-verified | outcome `detail`, `ignoredFeeOverride` |
| Settled/durable | Pass | source-verified | shortfall buyback at spot + adder (`:1584-1587`) posted once |
| Repeatable | Pass | source-verified | status changes prevent replay |

## Trace

- Force majeure: `appealEvidenceSatisfied` / `ForceMajeureClaimStatus`
  (`marketing-contracts.ts:1601-1609`) grants only with recorded evidence.
- Engine mutation: contract status/price/shortfall fields.
- Night: settlement pass.
- Ledger/NAV: net roll/cancel cents to marketing/cash.
- Source symbols: `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome`,
  `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome`.

Stage verdict: **fully functional** (source-verified).
