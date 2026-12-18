# Stage 3 - Living with contracts

**Persona intent.** Roll a contract when the delivery plan moves, cancel it into spot when the plan
is abandoned, and claim force-majeure relief only on recorded evidence - each with state and notices
that persist.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Not functional.** Rolling works in the handler, but both `cancel_forward_contract`
and `claim_force_majeure` write contract statuses that the invariant hub rejects, so every call is
turned into a boundary rejection by the dispatcher. The force-majeure evidence itself is also far
weaker than its description implies.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roll forward | `roll_forward_contract`, phase `*` (night still refused: non-read mutation) | `advancedSystemsToolEntries`, order 122.5, domain `markets`; required alternatives `positionId|position` | reads `contractId`, requires open contract and engine spot; `deliveryDay` defaults to today; fee override accepted only inside HTA roll band | posts roll fee, rewrites `priceCentsPerUnit` (spot, except priced HTA / basis / min-price), `deliveryDay`, `deliveryYearIndex` | settlement later reads the new terms | contract stays `open`; invariant accepts | `unrealizedSpreadCents`, `spreadSettled: false` | fee debits `marketing`, credits `cash` | `src/farmbench/tools/registry/advanced-systems.ts#rollForwardContractTool` line 1428; `src/farmbench/engine/marketing-contracts.ts#contractRollOutcome` line 1526 | source-verified |
| Cancel forward | `cancel_forward_contract`, phase `*` | `advancedSystemsToolEntries`, order 122.6 | requires open contract and engine spot; `contractCancelOutcome`; requires cash for a net cost | posts spread and fee, rewrites contract through `cancelledForwardTerms({})` | none (contract no longer settles) | writes `status: 'cancelled'`; invariant `assertMarket` allows only `open|pending_payment|settled|defaulted` (`invariants.ts:1805`) | notice `CONTRACT_CANCELLED` | spread to cash/marketing, fee to marketing/cash | `advanced-systems.ts#cancelForwardContractTool` line 1779; `src/farmbench/engine/marketing-plan.ts#cancelledForwardTerms` line 729; `src/farmbench/engine/info-state.ts#EXCUSED_CONTRACT_STATUSES` line 156 | source-verified |
| Claim force majeure | `claim_force_majeure`, phase `*` | `advancedSystemsToolEntries`, order 122.7 | requires open contract; evidence from persisted `state.forceMajeure` plus inspector notice; caller booleans echoed in `ignoredArgs` | rewrites contract through `relievedForwardTerms({})` | relieved reconciliation at delivery (`settleDueForwardContracts` lines 1041-1100) | writes `status: 'relieved'`; same invariant rejects | notice `FORCE_MAJEURE_RELIEF` | at delivery, debits `marketing` / credits `cash` by shortfall × cancellation-fee band | `advanced-systems.ts#claimForceMajeureTool` line 1950; `marketing-plan.ts#relievedForwardTerms` line 724 | source-verified |
| File force majeure | `file_force_majeure`, phase `*` | `complianceToolEntries`, order 39.5, domain `compliance` | derives `zeroTicks = non-trafficable fields × 4`, `windowTicks = 4`; ignores caller ticks; writes record when eligible | `state.forceMajeure = {filed: true, zeroTicks, windowTicks}` | read by claim, tax-audit waiver, appeal evidence | `assertAdvancedSystemsState` validates shape (`invariants-advanced-systems.ts:245`); record is never cleared | `FORCE_MAJEURE_FILED` notice | none | `src/farmbench/tools/registry/compliance.ts#file_force_majeure` line 869; `src/farmbench/engine/marketing-contracts.ts#fileForceMajeureRecord` line 239; `src/farmbench/engine/programs.ts#forceMajeureEligible` line 43 | source-verified |
| Relief reconciliation | automatic at delivery day | part of markets system | for `status === 'relieved'` due contracts | posts fee and sets `settled` + `reconciliationCents` | `createMarketSystem` → `settleDueForwardContracts` | would make contract `settled` with delivered+shortfall ≠ quantity (invalid) | `FORCE_MAJEURE_RECONCILIATION` notice | marketing debit / cash credit | `marketing-contracts.ts#forceMajeureReconciliationCents` line 111; settlement lines 1041-1100 | source-verified |
| Invariant guard on tool return | dispatcher | every non-read tool call | `invokeToolCore` calls `assertStateInvariants(nextState)` | none (rejects) | n/a | returns `VALIDATION_ERROR`, `reason: INVARIANT_VIOLATION` | rejection envelope | no ledger committed | `src/farmbench/runner/dispatcher.ts` line 1620 | source-verified |

## Trace details

1. **Roll.** `contractRollOutcome` clamps a caller fee into `CONTRACT_FEE_BANDS.htaRoll`, charges
   `quantity × fee`, and reports the price spread as unrealized. The handler then overwrites the
   contract price with the engine spot (unless the HTA is already priced or the variant is
   basis/min-price) and accepts any `deliveryDay` 1..365 - it does not require the new delivery to be
   later than the old one, despite the description. The contract keeps `open` status, so the
   invariant is satisfied. The roll is technically supported.
2. **Cancel.** The handler computes `net = contracted - buyback - fee`, posts it in two legs and
   replaces the contract with `cancelledForwardTerms({})`, which sets `status: 'cancelled'` and zeroes
   delivered/shortfall/settlement/receivable. `assertMarket` only accepts the four delivery statuses,
   so the dispatcher rejects the returned state with `INVARIANT_VIOLATION`. The `EXCUSED_CONTRACT_STATUSES`
   predicate exists and its comment says "the invariants hub uses this predicate", but no invariant
   module imports it (only `marketing-plan.ts` re-exports it). The tool is therefore dead.
3. **Force majeure.** `file_force_majeure` can succeed because `forceMajeure` itself is validated. But
   `claim_force_majeure` writes `status: 'relieved'`, which the same invariant rejects: dead tool.
   The reconciliation branch is consequently unreachable in a valid run.
4. **Evidence quality.** `forceMajeureEligible` only requires `zeroTicks > 0`; the handler computes
   `zeroTicks` from the *instantaneous* count of non-trafficable fields times four against a fixed
   4-tick window. One non-trafficable field on the filing day is enough. The record persists for the
   rest of the run and is never cleared, so any later contract can be relieved. If the status
   invariant were relaxed, this would be a cheap universal escape from a locked price (12.5 c/bu
   reconciliation vs the spot+15 c/bu buyback), and it would also satisfy the appeal evidence gate.

## Findings

- **CDM-03 (High):** cancel and force-majeure writes are rejected by the invariant hub; both tools
  are dead.
- **CDM-12 (Medium):** force-majeure evidence is instantaneous, single-window and permanent, and can
  relieve any contract.
- **CDM-14 (Medium):** `roll_forward_contract` advertises `positionId` as required but reads
  `contractId`.
