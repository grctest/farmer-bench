# Stage 2 — Acquisition: cash, lease, 28-day lead and used condition

**Stage verdict:** **Partially functional**. Cash debiting, the 28-day availability stamp, the used-condition math and once-only posting are source-verified; the lease never returns (PP4-05), late orders are accepted without a specific reason and the lead is not pre-disclosed (PP4-09), and the schema hides `used`/`financed`/`options` (PP4-04).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Executed — buy debits 2,600,000¢ once, unique asset | `tools/registry/machinery.ts:352-355,418-483`; `engine/equipment-acquisition.ts:17-44` | source-verified | PASS |
| Executed — 28-day lead applied before usable | `machinery.ts:355,425-461`; `engine/machinery.ts:348-365,390-398`; `engine/scheduler/machine-capability.ts:93-104` | source-verified | PASS |
| Executed — lease charges 58,500¢/month via ledger with same lead | `tools/registry/machinery.ts:705-725,741-837`; `engine/finance/obligations-night.ts:335-383` | source-verified | PASS (return missing — PP4-05) |
| Effective — used condition 58 / 2,000 h lowers price, rate, raises hazard | `machinery.ts:333-335,434-445`; `engine/machinery.ts:214-221,201-211` | source-verified | PASS |
| Observable — late order rejected with specific reason | no order-time gate in `machinery.ts:315-505`; only `MACHINE_NOT_DELIVERED` later | source-verified | **FAIL — PP4-09** |
| Settled — cash/asset/liability balance via `postLedgerEntry` + invariants | `equipment-acquisition.ts:29-43`; `engine/state/invariants.ts:699-700,795-903` | source-verified | PASS |
| Repeatable — lease term ends / asset returns | `obligations-night.ts:335-383` (payments only) | source-verified | **FAIL — PP4-05** |

## Full trace

- **Public tool / action + exact schema.** `buy_machine` (`tools/registry/machinery.ts:309-315`) reads `equipmentId`, optional `used`, `options`/`optionIds`, `financed`, `machineId` (`:316-364`); `lease_machine` reads the same plus a 12-month schedule (`:689-838`). Both use generated closed schemas missing `used`/`financed`/`options` (PP4-04). `get_machinery_status` (`:184-305`) reads `delivered`, `availableDay`, `resaleValueCents` back.
- **Registration / availability predicate.** Both are `phase: 'M/A/E'`, domain `machinery`, no `available`/`prerequisite`; admitted by `availableToolsForState` (`tools/registry.ts:498-517`) subject only to handler cash checks. `TOOL_REGISTRY` uniqueness holds (`:431-441`).
- **Handler.** `buy_machine` computes new price 2,600,000¢ / used 1,365,000¢ (catalog `equipment.json:733-735`), applies option price/weight, checks loan limit, cash, duplicate id (`:317-424`), stamps lead/availability (`:425-462`), posts equipment debit/cash credit (`:463-480`) and calls `buyMachine(..., { cashAlreadyPosted: true })` (`:481-483`). Used machine: `condition = USED_MACHINE_CONDITION = 58`, `engineHours = 2000`, `lastServiceEngineHours = 2000`, `resaleValueCents = used_price × 58%` (`:434-445`). `lease_machine`: first month posted to `rent`/`cash` (`:741-758`), months 2–12 scheduled every 30 days (`:759-779`), machine appended with zero basis (`:812-817`), expiry only in return data (`:834-835`).
- **Engine mutation.** `buyMachine` appends machine + records purchase basis (`equipment-acquisition.ts:17-44`); `issueTermLoan` credits proceeds when financed (`machinery.ts:370-417`); `leaseMachineCostCents = monthly × 12` (`equipment-acquisition.ts:71-76`).
- **Scheduler / Night caller.** Availability gate `machineDelivered` (`engine/machinery.ts:390-398`) applied at activation/dispatch (`machine-capability.ts:93-104`); Night `machineryLeaseNight` posts due lease rows (`obligations-night.ts:335-383`) but never returns the asset (PP4-05); Night delivery notices (`machinery-system.ts:310-314`).
- **Persisted state + invariants.** Machine state stores equipmentId, condition, engineHours, fullConditionValue/resale basis, lead/availability fields (`machinery.ts:430-462,785-811`). `assertStateInvariants` checks cash=ledger cash, unique machine ids and non-negative integer money (`invariants.ts:699-700,795-903`), run each tick (`tick.ts:103`).
- **Observation / alert.** `get_machinery_status` reports `delivered`, `availableDay/YearIndex`, `condition`, `resaleValueCents`, `saleQuoteCents` (`machinery.ts:239-300`). No pre-purchase catalog read exists (PP4-09); no lease-expiry alert exists (PP4-05).
- **Ledger / NAV settlement.** Equipment purchase debits `equipment`, credits `cash` once (`:463-480`); lease debits `rent`, credits `cash` monthly (`:741-758`, `obligations-night.ts:344-369`); `scoreFarmRun` sums `resaleValueCents` (`scoring.ts:461-462`). A leased machine's zero basis keeps NAV neutral but the asset never leaves (PP4-05).

Linked findings: PP4-04, PP4-05, PP4-09.
