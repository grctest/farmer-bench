# Stage 2 — Acquisition: cash, lease, lead time and used condition

Verdict: **Not functional** for the cutter. The buy/lease machinery is real and catalog-driven, but it cannot be exercised for `flower_cutter` because no catalog row supplies the price triplet, seven-day lead or implement class.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | Machinery buy/lease tools exposed generically; the cutter id is not an admissible argument value |
| Reachable | Fail | No catalog row to resolve; no cash price or lease figure can be read |
| Executed | Fail | No handler path can debit a cutter price or stamp a cutter asset |
| Effective | Fail | No seven-day lead, no unique `machineId`, no used-condition haircut for this implement |
| Observable and recoverable | Fail | No `MACHINE_DELIVERED` notice can name a cutter; no enabling tool for a late order |
| Settled and durable | Fail | No cash/asset/liability posting exists for the cutter |
| Repeatable and economical | Fail | No acquisition cycle exists; hypothetical price arithmetic is not evidence |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Generic cash purchase path exists | `src/farmbench/engine/equipment-acquisition.ts#buyMachine:53` | Prices from catalog truth; requires a loadable catalog row | source-verified |
| Generic lease pricing exists | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents:107` | Computes lease cost from catalog and state; no flower row | source-verified |
| Seven-day lead is a catalog field | `src/farmbench/catalog/data/equipment.json:737` | `forage_cutter` has `lead_time_days:7`; no flower equivalent | source-verified |
| Used-condition basis is generic machinery state | `src/farmbench/engine/machinery.ts#resaleValueAtCondition:400`, `#USED_MACHINE_CONDITION` | Condition/hours drive resale for owned machines; none is a cutter | source-verified |
| Rate/hazard scaling is live but has no cutter input | `src/farmbench/engine/machinery.ts#machineWorkRateFactor:286`, `#breakdownHazard:266` | Applied to catalog machines; no `stemCutRate` or flower catalog row exists | source-verified |
| Ledger posting is the only cash authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced postings only; no cutter posting is produced | source-verified |
| Opening fleet has no cutter | `src/farmbench/engine/scenario.ts#STRUCTURES:83` and opening fleet construction | Default opening carries generic tractors; no `flower_cutter` | source-verified |
| Design intent describes buy/lease acquisition | `lat.md/machinery-labor.md:39` | Documents acquisition and auctions generically; no flower implement | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `buy_machine`/`lease_machine` are provider-visible through `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:690`; their handler keys (`equipmentId`, `used`, `options`, `financed`) exist generically. No schema advertises a cutter id because `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog:176` loads none.
2. **Registration / availability.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#availableToolsForState:714`. Buy/lease are phase-gated `M/A/E`; no cutter-specific prerequisite exists.
3. **Handler.** `src/farmbench/runner/dispatcher.ts#invokeTool:832` validates and normalizes via `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:325` and `src/farmbench/runner/tool-validation.ts#validateToolArgs:39`, then resolves the catalog row; resolution fails for the absent id.
4. **Engine mutation.** `buyMachine:53` would add a machine to fleet state and post cash once; it cannot do so without a row. `leaseMachineCostCents:107` likewise has no price to charge.
5. **Scheduler / Night caller.** Delivery notices are emitted generically by the machinery Night pass; no cutter order exists to deliver.
6. **Persisted state + invariants.** `assertStateInvariants:102` guards unique machine ids; no cutter id is issued, so no invariant is exercised for it.
7. **Observation / alert.** `buildObservation:2280` reports owned machinery only; no acquisition hint or delivery deadline can be named for the cutter.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` would post cash and `computeNav:757` would count the asset; both are untouched because no acquisition occurs.
9. **Exact symbols / evidence class.** All symbols above are **source-verified**; the doc row is **committed-artifact**. No **runtime-probed** acquisition was performed.

## Findings

FCUT-01 and FCUT-06 (High) apply. A late-order rejection code (`LATE_ORDER`) has no cutter call site even though the seven-day lead is a published catalog field. See `findings-and-fixes.md`.
