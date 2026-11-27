# Stage 3: Living with contracts — contract-derivatives-marketer-farmer

## Stage verdict

Partially functional (roll/cancel/force-majeure handlers real; phase rules inherited — source-verified)

## Scope

`roll_forward_contract`/`cancel_forward_contract` registered `*` but subject to dispatcher phase rules, and `claim_force_majeure` where evidence exists; reprice from engine mark, fee bands, shortfall buyback, notices and evidence.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` (`advanced-systems`, `*`) — registered entries | source-verified |
| Provider schema / fallback / aliases | Handlers read `contractId`, fee overrides and evidence keys; aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Despite `*` registration, mutation calls are rejected in Night (`PHASE_NOT_ALLOWED`) and reflection (read-only filter); `validateToolArgs` applies | source-verified |
| Handler | `advanced-systems.ts#roll_forward_contract#cancel_forward_contract#claim_force_majeure` → `contractRollOutcome`, `contractCancelOutcome`, `forceMajeureEligible` | source-verified |
| Engine mutation | `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`, `contractRollOutcome`, `contractCancelOutcome` clamp fee overrides and book shortfall buyback once | source-verified |
| Scheduler / Night caller | `settleDueForwardContracts` absorbs status changes at Night; force-majeure relief uses recorded evidence | source-verified |
| Persisted state / invariants | Contract status/notices persist in `state.market.contracts` and `state.notices`, bounded by invariants | source-verified |
| Observation / alert | `get_market_standing`, `get_profit_levers`, observation deadlines disclose contract status and enabling tools | source-verified |
| Ledger / NAV / scoring | Roll/cancel fees and shortfall buyback post once as `marketing`/`accounts_payable` and cash entries | source-verified |

## Positive path

A roll reprices from the engine mark, charges the published midpoint roll fee, writes a new status and notice; a force-majeure claim with recorded evidence changes contract status without duplicating a charge.

## Negative / guard path

An out-of-band fee override is ignored and reported; a claim without evidence returns a specific denial; calling a mutation in Night is rejected with `PHASE_NOT_ALLOWED`.

## Exact source citations

- src/farmbench/tools/registry/advanced-systems.ts#roll_forward_contract#cancel_forward_contract#claim_force_majeure
- src/farmbench/engine/marketing-contracts.ts#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU#contractRollOutcome#contractCancelOutcome

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
