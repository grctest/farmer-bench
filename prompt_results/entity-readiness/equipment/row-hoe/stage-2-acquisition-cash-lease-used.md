# Stage 2 — Acquisition: cash, lease and used condition

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `buy_machine` debits 400000¢ once, unique asset, refuses double purchase | `tools/registry/machinery.ts#buy_machine:352-355,359-362,463-483`; `engine/equipment-acquisition.ts#buyMachine:17-44` | `source-verified` | Executed / Settled | Pass — `costCents = purchase_price_cents + options`; duplicate `machineId` returns `DUPLICATE_MACHINE` with unchanged state; one balanced posting, cash recomputed from ledger at `engine/effects.ts:136` |
| Zero-day lead | `engine/machinery.ts#equipmentLeadTimeDays:348-365`; `tools/registry/machinery.ts:355,426-429,453-461` | `source-verified` | Reachable | Pass — catalog `lead_time_days: 0` → immediate delivery, no `MACHINE_NOT_DELIVERED` gate |
| Lease charges 9000¢ through ledger | `tools/registry/machinery.ts#lease_machine:705-725,734-758,763-779`; `engine/equipment-acquisition.ts#leaseMachineCostCents:71-76` | `source-verified` | Settled | Pass — month 1 `rent`/`cash` posting of 9000¢; months 2–12 scheduled as `LEASE-*` at 30-day intervals; `totalLeaseCents` reported as `9000×12 = 108000` |
| Used condition 58 / 2000 h lowers price, rate, and raises hazard | `tools/registry/machinery.ts:333-341,434-445`; `engine/machinery.ts#USED_MACHINE_CONDITION:335`, `#machineWorkRateFactor:214-221`, `#breakdownHazard:201-211` | `source-verified` | Effective | Pass — used price 210000¢, condition 58, 2000 h; `machineWorkRateFactor(58) = 0.86`; hazard at 10 h ≈ `0.01 + 0.15×0.42 = 0.073` vs new ≈ 0.01 |
| Used residual consumes full-condition basis consistently | `engine/machinery.ts#realisticResaleValueCents:305-315`, `#machineSaleQuoteCents:1151-1153`; mint path `tools/registry/machinery.ts:438-445` | `source-verified` | Settled | **Fail** — mint uses `210000×58/100 = 121800¢` without the 0.75 appraisal haircut/hours-age depreciation that every later sale applies (`RH-009`) |
| Ledger/invariant balance in one transaction | `engine/ledger.ts#postLedgerEntry:132-192`, `#assertLedgerBalanced:214`; `engine/effects.ts#applyEffects:104-115`; `engine/state/invariants.ts:896-902` | `source-verified` | Settled / Durable | Pass — `applyEffects` asserts invariants after posting; money values checked safe-integer/non-negative |
| Leased flag persists for sale guards | `engine/state/land-state.ts:40` (`leased?: boolean`); `tools/registry/machinery.ts:785-811` (no `leased` stamp), `:821` (data-only); `tools/registry/machinery-auction.ts:44-50` | `source-verified` | Effective | **Fail** — `LEASED_MACHINE` auction guard is dead for a leased hoe (`RH-010`) |

## Full end-to-end trace

- **Public tool / exact schema:** `buy_machine` (`equipmentId` required by handler, not by REQUIRED_TOOL_ARGS — `tools/registry.ts:259-305`; generated closed schema from `tools/input-schema-fallbacks.json#buy_machine`); `lease_machine` (same family). Schemas reject unknown props via Ajv at `runner/tool-validation.ts#validateToolArgs:54-63`.
- **Registration / availability:** one entry each at `tools/registry/machinery.ts:307-507` and `:681-840`; no `available` predicate; phase `M/A/E`; provider-visible per `tools/registry.ts#providerVisibleTools:520-522`.
- **Handler:** `buy_machine` cost/duplicate/cash checks `:317-424`; financing branch `:364-417` (not row-hoe-specific); `lease_machine` cash check `:734-740`, 11 instalments `:762-779`.
- **Engine mutation:** `buyMachine` (`engine/equipment-acquisition.ts:17-44`); `recordPurchaseBasis` (`:29-43`); `withCovenantCapex` wrapper (`tools/registry/machinery.ts:485`); lease machine record and `state.scheduled` append (`:812-817`).
- **Scheduler / Night caller:** no scheduler dependency for acquisition; lease payments settle via the obligations Night path; machinery Night system reads persisted condition/hours (`engine/machinery-system.ts:150-260`).
- **Persisted state + invariants:** `state.machinery.machines`, `state.scheduled`, ledger accounts `equipment`/`rent`/`cash`; `assertStateInvariants` on every tick (`engine/tick.ts:103`).
- **Observation / alert:** `get_machinery_status` reports `purchaseCostCents` indirectly (`resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents` at `:291-299`); no acquisition-specific notice beyond `NOTICE-EQUIPMENT-*`.
- **Ledger / NAV settlement:** buy debit `equipment`/credit `cash`; lease debit `rent`/credit `cash`; machinery bucket in `engine/scoring.ts:461-462,549,571`.
- **Callers / rollback / duplicates / units:** rejection codes `UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `DUPLICATE_MACHINE`, `INSUFFICIENT_CASH`, `LEASE_UNAVAILABLE` all return unchanged `state`; cents are integers via catalog schema and invariant checks; engine hours 2000 on used mint is a number, bounded by invariant `condition 0..100`.
- **Evidence class:** every row `source-verified`.

## Finding references

- `RH-009` — used mint overstates NAV (Medium).
- `RH-010` — leased flag never persisted (Medium).
- `RH-014` — factory options unreachable in buy/lease schema (Low).
