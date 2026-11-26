# Stage 10 — Byproducts and manure

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `apply_manure` registered (domain `field_work`/operations group), plus manure-storage tools. |
| Reachable | PASS | Needs an existing field and herd; capacity/setback checks. |
| Executed | PASS | Tick books `manureKg` on herd; tool debits it and credits field soil. |
| Effective | PASS (technical) | Nutrient content, setback warnings, capacity and winter/snow checks are real; no per-kg cash sale path in scope. |
| Observable / recoverable | PASS | `INSUFFICIENT_INVENTORY`, `CAPACITY_EXCEEDED`, setback warnings in result data. |
| Settled / durable | PASS | `herd.manureKg` and field soil state persist across ticks/year boundary. |
| Repeatable / economical | UNVERIFIED | No probe; `laborMachineryAndSpreadingCost: 'not_modeled'` is disclosed in the tool result (`manure.ts:630`). |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `apply_manure` args `fieldId|field_id`, `herdId|herd_id`, `manureKg|manure_kg`, `acres`, `applicationMethod`, `snowCoverCm`, setback/weather args — `tools/registry/manure.ts:180-280`; tool entry `:647`. |
| Registration / availability | `manureToolEntries` in `TOOL_REGISTRY` — `tools/registry.ts:145`; no livestock prerequisite on the tool itself but it resolves a herd from state. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `apply_manure` invoke — `tools/registry/manure.ts:180-639`; asserts `herd.manureKg` available `:215-222`, acre capacity `:224-237`, application method `:239-254`; computes setback and winter assessment `:280-560`. |
| Engine mutation | Tick adds `animal.daily_manure_kg_per_head / 4` to `herd.manureKg` — `engine/livestock-tick.ts:1086-1089`; `updateLivestock` accumulates `:294`; `manureKgPerHead = 25` for `beef_cow_calf` — `animals.json:51`; `manureForDays` — `engine/calibrated-livestock.ts:104-112`; `manure-storage.ts:271` sums live-herd manure; `intercropping.ts:295-330` adds grazing deposition; `automation-effects.ts:246-255` scrapes 40% when serviced. |
| Scheduler / Night caller | `createLivestockSystem.run` nightly — `engine/livestock.ts:338-681`; no work-order binding for spreading (`lat.md/scheduler.md:11`). |
| Persisted state + invariants | `herd.manureKg`, `field.soil`, `extendedSystems.compliance.filings.manureApplicationRecords`; `manure-invariants.ts:50-51` validates `manureKg>0`; `invariants.ts:89`. |
| Observation / alert | `setbackBreach`, `manureWarnings`, `winterRuleAssessment`, efficacy factor in tool result — `manure.ts:560-572,624-637`; nutrient N/P/K per acre reported `:560-567`. |
| Ledger / NAV | No cash settlement for manure in scope; spreading changes soil nutrients (crop yield downstream, out of scope). `laborMachineryAndSpreadingCost` explicitly `not_modeled` — `manure.ts:630`. |

## Assessment of the prompt's specific questions

- **25 kg/head/day accumulates via `advanceHerdForTick`?** Yes — 25 kg is quartered per tick and added to `herd.manureKg` (`animals.json:51`; `livestock-tick.ts:1087`; `livestock.ts:294`). `source-verified`.
- **Can be land-applied with correct nutrient content?** Yes — `apply_manure` computes N/P/K and efficacy, validates units (`manure.ts:560-593`), credits field soil `:594-602`. `source-verified`.
- **Spreading respects setback and capacity?** Yes — setback warnings `:568-570`, acre capacity `:224-237`, method/frozen/snow checks `:239-280`. `source-verified`.
- **Confined hay-barn manure distinct from pasture deposition?** Yes in state: tick books `herd.manureKg` regardless of housing; `intercropping.ts:295-330` adds separate `manureKgHa` for grazing. But there is no explicit per-source sub-ledger on the herd; distinction is by code path, not a persisted source tag. `source-verified` (partial).
- **Fixed-seed tick persists quantity across phase boundary?** `herd.manureKg` is a plain persisted field and passes `assertStateInvariants` (`invariants-livestock.ts:264-272`); source-verified, **not** runtime-probed.

## Findings

- No Critical/High defect in this stage. A `committed-artifact` claim in `lat.md/nutrient-herd-detail.md:39-41` about reserves/mortality is consistent with source; no runtime proof.

## Regression scenarios

- Positive: after 4 ticks with 6 head, `herd.manureKg` increases by 600 kg; `apply_manure manureKg:600` debits it to 0 and credits field N/P/K. (Proposed, arithmetic from `animals.json:51`.)
- Negative: `apply_manure manureKg:601` → `INSUFFICIENT_INVENTORY`; `acres > field.acres` → `CAPACITY_EXCEEDED`; no soil change. (Proposed.)
