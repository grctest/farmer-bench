# Stage: no free barn saving

Design intent: the prompt asks that the avoided barn cost is offset by spoilage and replacement feed cost.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `storageId` is a bale argument; storage cost is returned (`src/farmbench/engine/forage.ts:1094-1101`, `:1149`). |
| Reachable | Yes | all four storage kinds are selectable (`:930-931`). |
| Executed | Yes | `costCents = quantityKg * costCentsPerKg` (`:1094`). |
| Effective | Yes | field and barn both cost 0; bag 2c/kg; bunker 1c/kg (`src/farmbench/engine/forage-constants.ts:7-12`). |
| Observable/recoverable | Yes | the bale response reports `costCents`; the lot reports storage and moisture. |
| Settled/durable | Yes | the charge posts through `pay(..., 'storage')` (`:1095-1101`). |
| Repeatable/economical | Yes | the field stack loses 4%/month plus combustion risk versus 0.5% in the barn. |

## Per-stage trace

- **Barn cost:** `FORAGE_STORAGE.barn.costCentsPerKg = 0`, so there is no barn cash to avoid.
- **Field cost:** also 0, but monthly loss is 4% versus 0.5% (`forage-constants.ts:8-9`) and capacity is 25,000 kg versus 60,000 kg (`:22-29`).
- **Replacement feed:** `applyForageBudgetClosure` buys the winter shortfall at nominal feed value when cover is short (`src/farmbench/engine/forage.ts:856-873`; `lat.md/crops.md#Forage enterprise`).
- **Ledger/NAV:** the storage charge is a cash cost; spoilage lowers NAV through inventory value.
- **Source symbol:** `src/farmbench/engine/forage.ts#baleForage`; `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`.
- **Evidence class:** source-verified.

## Notes

The tactic's premise ("avoid barn cost") is empty because barn storage is free; the field stack is a capacity extension with strictly higher spoilage. The offset the prompt asks for exists (spoilage + combustion + replacement feed), so this is not a finding of free outdoor storage.
