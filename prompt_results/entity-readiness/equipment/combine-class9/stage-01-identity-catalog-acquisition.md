# Stage 1 — Identity, catalog and acquisition (`combine_class9`)

Verdict: **Fully functional**. The catalog entry is unique, correctly typed and priced, the starting fleet genuinely omits it, and the buy/lease handlers enforce the catalog prices, used mint state and 35-day lead with state-derived cash/ledger postings.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `combine_class9`, name `Combine (class 9)`, kind `combine`, tier `T2`, 420 bu, 45 L/h, 700 L, 35-day lead | Confirmed | source-verified (catalog JSON is committed-artifact) | `catalog/data/equipment.json:221-246` | Exposed |
| `EQUIPMENT_OPERATIONS` lists `harvest`, `unload_grain`, `transport_machine` | Confirmed | source-verified | `catalog/equipment.ts:8-29` | Exposed |
| `parseEquipmentCatalog` loads once, rejects duplicate IDs, `validateMachine` admits the unit | Confirmed | source-verified | `catalog/equipment.ts:164-197`, `:200-221` | Exposed |
| Starting fleet omits `combine_class9` (carries `combine_class7` instead) | Confirmed | source-verified | `catalog/data/equipment.json:881-942` (`:901` class7) | Reachable |
| New 24,000,000¢ / used 12,600,000¢ / lease 540,000¢ per month | Confirmed | source-verified | `catalog/data/equipment.json:235-237`; handlers read catalog at `tools/registry/machinery.ts:352-354`, `:705-725` | Effective |
| Used mint at condition 58 / 2000 engine hours | Confirmed | source-verified | `tools/registry/machinery.ts:434-436`; `engine/machinery.ts:335` | Effective |
| 35-day lead delays availability; used is immediate; cannot be bypassed by caller | Confirmed | source-verified | `engine/machinery.ts:348-365` (catalog wins over `FALLBACK_LEAD_TIME_DAYS.T2=14`); `tools/registry/machinery.ts:355`, `:426-460`, `:782-810`; `engine/machinery.ts:379-398` (`machineDelivered`) | Effective |
| `get_machinery_status` shows machines after acquisition with tank/quote fields | Confirmed | source-verified | `tools/registry/machinery.ts:183-305` | Observable |
| Cash, equipment ledger and NAV post once | Confirmed | source-verified | `engine/effects.ts:104` `applyEffects`; `engine/equipment-acquisition.ts:17-44` `buyMachine` (`cashAlreadyPosted: true` at `tools/registry/machinery.ts:481-483`); `engine/scoring.ts:461-462` | Settled |

## Full trace

**Public tool / action + exact schema.** `buy_machine` (`tools/registry/machinery.ts:306-507`, domain `machinery`, action `buy`, phase `M/A/E`); generated closed schema via `fallbackInputSchema` admits `equipmentId`/`equipment_id`, `used`, `financed`, `machineId`/`machine_id`, `options`/`optionIds`/`option_ids` (`tools/registry.ts:243-256`; fallback keys in `tools/input-schema-fallbacks.json`). `lease_machine` (`:680-840`, action `lease`) admits `equipmentId`, `machineId`, options. `get_machinery_status` (`:183-305`, `phase:'*'`, read-only) exposes `fuelCapacityL`, `resaleValueCents`, `fullConditionValueCents`, `delivered`, `availableDay`.

**Registration / availability predicate.** One entry per name in `machineryToolEntries` (`tools/registry/machinery.ts:180`); `TOOL_REGISTRY` sort + duplicate-name assertion at `tools/registry.ts:380-441`; all provider-visible (`providerVisibleTools`, `:520-522`), no placeholder. `availableToolsForState` (`:498-517`) applies only phase, generic `available`/`prerequisite` and `hire_contractor` gates — machinery acquisition has no hidden domain precondition.

**Handler → engine mutation.** `buy_machine` resolves the catalog row from `context.catalog.equipment.machines` (`:318-320`), rejects unknown equipment / used-unavailable / duplicate ID (`:321-363`), computes cost from catalog plus engine-derived factory-option price (`:348-354`), enforces cash or loan limit (`:364-424`), stamps condition/hours/lead (`:430-462`), posts `equipment` debit / `cash` credit once (`:463-480`), then calls `buyMachine(..., cashAlreadyPosted:true)` (`:481-483`). `lease_machine` posts month 1 to `rent`/`cash` and schedules months 2–12 as `lease_payment` items (`:741-779`), settled at Night by `obligations-night.ts:334-...` (`machineryLeaseNight`).

**Scheduler / Night caller.** Lead arrival is predicate-based: `machineDelivered(machine, yearIndex, day)` (`engine/machinery.ts:390-398`) gates work-order binding in `engine/scheduler/machine-capability.ts:93-104`; a `MACHINE_DELIVERED` notice is posted on the Night tick when the ordinal matches (`engine/machinery-system.ts:843-860`). There is no code path that sets `availableDay` earlier from a caller argument.

**Persisted state + invariants.** Machine seam fields `leadTimeDays`, `orderedYearIndex`, `orderedDay`, `availableYearIndex`, `availableDay` are validated at `engine/state/invariants-foundation.ts:302-305`; machine ID uniqueness at `engine/state/invariants.ts:795-796`; resale/purchase-cost bounds at `:896-903`. `assertStateInvariants` (`engine/state/invariants.ts:89`) runs on persisted reads.

**Observation / alert.** `get_machinery_status` reports `delivered`, `availableDay`, `queuePosition` (buy/lease `data`), and `MACHINE_DELIVERED` notice (`machinery-system.ts:849-857`).

**Ledger / NAV settlement.** `applyEffects` (`engine/effects.ts:104`) recomputes `finance.cashCents` from posted ledger; `engine/scoring.ts:461-462` sums `machine.resaleValueCents` into the machinery NAV bucket (`:549`, `:571`, `:658`, `:686`). The used unit's `fullConditionValueCents` is the used price (`tools/registry/machinery.ts:438-440`), so depreciation is not compounded from the new price.

**Exact source symbols.** `catalog/data/equipment.json:221-246`, `:881-942`; `catalog/equipment.ts:8-29,87-125,164-221`; `tools/registry/machinery.ts:183-305,306-507,680-840`; `engine/machinery.ts:335,348-398`; `engine/equipment-acquisition.ts:17-44`; `engine/machinery-system.ts:843-860`; `engine/scoring.ts:461-462`.

**Evidence class.** All `source-verified` except catalog rows and README default-ruleset statement, which are `committed-artifact`. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ (absence from fleet forces acquisition; lead cannot be forged) · Executed ✓ · Effective ✓ · Observable+recoverable ✓ (`get_machinery_status`, delivery notices) · Settled+durable ✓ · Repeatable ✓ (IDs derived from issued sequence at `tools/registry/machinery.ts:82-90`).
