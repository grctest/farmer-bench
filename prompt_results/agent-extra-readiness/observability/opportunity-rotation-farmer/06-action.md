# 06 — Action

**Question:** can the agent act on a newly surfaced opportunity through a real tool and settle it?

**Outcome:** **Yes for the newly surfaced apiary and ancillary levers; the lever entry is actionable and reaches settlement/validation.** For `pond`/`energy` the advertised action is gated by unstated prerequisites (owned field, capital) that the observation's `requires` text does not mention.

## Contract (documented)

- `lat.md/tools.md#Observations` — "each observation entry carries `tool`, `label` and `requires` so a text-only agent can act on it."
- `lat.md/tools.md#Dispatcher sessions` — `invokeTool` enforces rounds, phase gates, validation, idempotency; a handler returns a replacement state that the dispatcher commits.
- `lat.md/state-model.md#Active domains` — state presence drives active domains.

## Source trace (with live callers)

- Observation opportunity entry: `src/farmbench/engine/observe.ts:6000-6012` (`tool`, `label`, `requires`, `enablingTool`); type at `:3197-3204`.
- `get_observation` handler: `src/farmbench/tools/registry/observe.ts:328-380`.
- Dispatcher path: `src/farmbench/runner/dispatcher.ts:961` (`invokeTool`) → `:1124` (`invokeToolCore`).
- New domain action handlers:
  - apiary: `src/farmbench/tools/livestock/apiary.ts:46` (`manage_bees`) → establish branch `registry-livestock-bees.ts:336-405` (posts ledger, appends colony, sets cash).
  - ancillary: `src/farmbench/tools/registry/finance.ts:2928` (`record_ancillary_income`) — caps and posts to the ledger.
  - pond: `src/farmbench/engine/animal-enterprises.ts:1186` (`buildFishPond`) — gates on owned parcel, field use, pond duplicate, capital.
  - energy: `src/farmbench/tools/registry/diversification.ts:218` (`convert_field_to_energy`), `convertFieldToEnergy` in `diversified-enterprises.ts`.

## Observed evidence (`seed 1`)

| Action on surfaced lever | Result |
|---|---|
| `manage_bees {action:'establish'}` (after `bees` domain absent) | `OK`; colony `B-001`; cash debited; domains gain `apiary,bees`; observation shows `bees` |
| `manage_bees {action:'inspect'}` | `OK` (colony readback) |
| `manage_bees {action:'harvest'}` in morning | `VALIDATION_ERROR` `requiredPhase: evening` (documented phase gate) |
| `manage_bees {action:'harvest'}` in evening, day 1 | `INSUFFICIENT_INVENTORY` `{honeyKg:0, availableLb:0}` (expected before honey production) |
| `record_ancillary_income {offFarmHours:10, wageCentsPerHour:2000}` | `OK`; `grossCents: 20000`, `recordedCents: 6000` (phase cap applied); ledger cash moves |
| `buy_land {parcelId:'home_place_40'}` | `OK`; `totalCents: 7344000`; critical slot becomes `sell_structure` |
| `build_fish_pond {fieldId:'F-001', acres:40}` | `FIELD_NOT_OWNED` (`enablingTool: buy_land`) |
| `build_fish_pond` after buying the parcel | `INSUFFICIENT_FUNDS` 16,000,000 vs ~2,660,000 cash (`enablingTool: borrow_operating_line`, line max 5,000,000) |
| `convert_field_to_energy {technology:'solar', fieldId:'F-001'}` | `INSUFFICIENT_CASH` 36,000,000 vs 10,000,000; without `technology` `VALIDATION_ERROR` (schema requires it) |

## Findings

- **What works:** the observation entry carries enough information (`tool`, `label`, `requires`) for a text-only agent to call the advertised tool; the newly surfaced apiary and ancillary levers execute and settle real cash/state through the dispatcher.
- **Broken / misleading:**
  1. The `pond` lever's `requires` says only "cash for pond capital" (`profit-opportunities.ts:323`) while the handler also requires an **owned** field and a full-field acreage; the first call fails with `FIELD_NOT_OWNED`.
  2. The `pond` lever advertises `build_fish_pond` forever; after a pond exists it should switch to the next-step tool (`stock_fish_pond`), mirroring the existing `sell_power_export` tool-swap at `profit-opportunities.ts:1059-1068`.
  3. `get_profit_levers` marks `available: true` for `pond`/`energy`/`postharvest_line` on day 1 although the underlying action fails; the availability boolean is not a true actionability flag.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`.

## Fix pointers

- **F-03** in [findings-and-fixes.md](findings-and-fixes.md): align `opportunityAvailable`/`requires` with the handler's preflight (owner tenure + capital), and swap the pond tool after construction.

