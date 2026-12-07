# Stage 2 - Work enabled and compatibility (headers, crop scope, tank)

## Stage question

Does the combine carry `harvest`/`unload_grain`/`transport_machine`, bind only a combine-mount header whose crop scope covers the target, price a mismatched header at 18% loss instead of silently harvesting, charge 1 h + 8 kph switch travel, and produce persisted grain inventory from a matched header?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field`, `unload_grain`, `configure_machine` each registered once. |
| Reachable | Pass | source-verified | Opening fleet has `grain_header_20ft` and `corn_header_8row` on the combine mount. |
| Executed | Pass | source-verified | `checkMachineConfigure` enforces combine-mount headers; activation checks crop scope. |
| Effective | Pass | source-verified | `headerMismatchOutcome` prices mismatch (18% field loss + 5% dock); `harvestToInventory` mints `L-<order>`. |
| Observable & recoverable | Pass | source-verified | Mismatch needs an explicit override; refusal names the enabling tool. |
| Settled & durable | Pass | source-verified | Lot persists with grade, moisture, dockage and `combineLossApplied`. |
| Repeatable & economical | Pass (technical) | source-verified | Replay is idempotent via the lot id and the loss stamp. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Header mount hard rule | `src/farmbench/engine/machinery.ts:926-937` (`checkMachineConfigure`) | source-verified | Wired |
| Crop-scope check | `src/farmbench/engine/machinery.ts:967-972` (`headerCoversCrop`) | source-verified | Wired |
| Header switch 1 h, 8 kph | `machinery.ts:763` (`HEADER_SWITCH_HOURS`), `:766` (`SWITCH_TRAVEL_KMH`), `:942-957` | source-verified | Confirmed |
| Corn header scopes corn/corn_early/sorghum/sunflower | `equipment.json:810-835` | committed-artifact | Confirmed |
| Grain header scopes soybean/wheat/oats/barley/canola/dry bean | `equipment.json:775-812` | committed-artifact | Confirmed |
| 18% mismatch + 5% dock | `src/farmbench/engine/harvest.ts:437` (`HEADER_MISMATCH_LOSS_PCT`), `:454` (`headerMismatchOutcome`) | source-verified | Wired |
| Matched harvest mints a lot | `src/farmbench/engine/harvest.ts:811` (`harvestToInventory`) | source-verified | Wired |
| 350 bu tank gates a full pass | `src/farmbench/engine/scheduler/machine-capability.ts:316-329` (`GRAIN_TANK_FULL`) | source-verified | Wired |

## Full trace

- Public tool: `harvest_field` (`src/farmbench/tools/registry/field-work.ts:628`), `configure_machine` (`machinery-configure.ts`).
- Handler: `createHarvestWorkOrder` validates stand maturity, trafficability, header scope and combine configuration before booking.
- Engine mutation: `applyHarvestCompletion` (`crop-completion-harvest.ts`) computes yield, combine loss (`combineLossFromSettings`, `:832`), rock outcome, header mismatch, then `harvestToInventory` and the grain-tank increment (`:1586`).
- Scheduler/Night: the machinery Night pass applies loss to unstamped lots (`machinery-system.ts:1449`), but the field-harvest lot is stamped at creation (`crop-completion-harvest.ts:1324`).
- Observation: harvest report on the lot; field status.
- Ledger/NAV: the graded lot enters inventory and NAV; cash is minted only at sale.
- Invariants: lot ids unique and safe-integer quantities (`state/invariants.ts`).

## Source-verified specifics

- A header whose `mount` is `combine` cannot be fitted to a non-combine power unit (`machinery.ts:926-937`).
- A mismatched crop does not silently harvest: the activation gate refuses unless the agent acknowledges a priced mismatch.
- The tank is capped at capacity even if a caller forces an over-pass (`crop-completion-harvest.ts:1586-1590`).

## Gaps

- None material at this stage. The grain-tank observability gap is recorded in stage 5.
