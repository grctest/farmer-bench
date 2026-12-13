# Stage 2 - Treatment discipline

**Verdict: Executed and Effective in source; one caller-controlled withdrawal edge (Low).**

`manage_livestock action=treat` is dispatched from the action-handler table to `treatLivestock`, which assesses label precision, rejects species mismatch / vet-script / route / duration / underdose *blocking* cases, enforces a minimum withdrawal, extends it on overdose, scopes the dose to listed animals, and appends a persisted treatment record plus a precision record.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `manage_livestock` action `treat` | `src/farmbench/tools/livestock/livestock.ts:92` (registry entry, phase `M/A/E`, prerequisite livestock); action listed in `MANAGE_LIVESTOCK_ACTIONS` (`registry-livestock.ts:3558`) and routed via `HUSBANDRY_ACTION_HANDLERS` (`registry-livestock-husbandry.ts:1577`) | source-verified |
| Reachable | needs an owned herd | `available: (state) => state.livestock.length > 0` (`livestock.ts:97`); handler receives the resolved herd | source-verified |
| Executed | `treatLivestock` | `registry-livestock-husbandry.ts:978` | source-verified |
| Effective | product/species/dose/route/script/duration rules | `assessTreatmentPrecision` (`livestock-husbandry.ts:1224`) over `TREATMENT_PRODUCT_RULES` (`:1048`) and `RESTRICTED_PRODUCTS` (`:1108`) | source-verified |
| Effective | minimum withdrawal and overdose extension | `labelWithdrawalTicks` (`registry-livestock-husbandry.ts:1044-1052`), `WITHDRAWAL_TOO_SHORT` (`:1053`), `withdrawalTicks = max(requested, precision)` (`:1065`) | source-verified |
| Effective | per-head scope | `parseAnimalScope` + `ANIMAL_IDS_PER_OP_CAP` (`registry-livestock-husbandry.ts:1074-1095`), `individuals[].withdrawalUntilDay/YearIndex` (`:1129-1143`) | source-verified |
| Persisted | treatment id | `recordTreatment` → `TRT-<groupId>-<startedTick>` (`livestock-health.ts:165`) | source-verified |
| Observable | sale gate consumes the same clock | `saleGateForHerd` (`livestock-cohorts.ts:1708`) via `livestockSaleGate` (`livestock-sale-gate.ts:476`) | source-verified |
| Settled | no cash posted by `treat` itself; medicine cost is not charged here | handler only mutates livestock | source-verified |
| Repeatable | treating twice is allowed; ids can collide (see FS-04) | `recordTreatment` id has no per-call suffix at this call site | source-verified |
| Runtime | fixed-seed season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Wrong species blocks the treatment | `PRODUCT_SPECIES_MISMATCH` (`livestock-husbandry.ts:1248-1257`) | source-verified |
| Restricted product needs a script id | `VET_SCRIPT_REQUIRED` (`:1258-1270`), `RESTRICTED_PRODUCTS` (`:1108`) | source-verified |
| Underdose is allowed but does not clear the condition | `UNDERDOSE_RISK` (`:1341-1351`) | source-verified |
| Overdose extends withdrawal by 1.5x | `:1352-1364` and `registry-livestock-husbandry.ts:1050` | source-verified |
| Caller cannot shorten below the label | `WITHDRAWAL_TOO_SHORT` (`registry-livestock-husbandry.ts:1053-1064`) | source-verified |
| Successful treatment persists a grouped treatment plus precision record | `registry-livestock-husbandry.ts:1144-1155` | source-verified |
| Per-head treatments stamp individual withdrawal days | `:1125-1143`; ticks→days `ceil(ticks/4)` | source-verified |

## Gaps

- **FS-05 (Low):** an *unlisted* product name is accepted with the caller's `withdrawalTicks` (default 48), and a caller-supplied `0` passes because the label floor is `0` for unknown products (`livestock-husbandry.ts:1238-1247`, `registry-livestock-husbandry.ts:1047-1064`). A treatment can therefore be recorded with no withdrawal by naming a product the rule table does not know.
- **FS-04 (Low):** the treatment id is `TRT-<groupId>-<startedTick>` with no suffix at this call site (`livestock-health.ts:165`, `registry-livestock-husbandry.ts:1096-1102`), so two treatments of the same herd in one phase share an id.
- No medicine cost is posted by `treat`; if the persona intends treatment to be a cash decision this is a missing economic leg (not counted as a finding because the label rules own the gate, not pricing).

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
