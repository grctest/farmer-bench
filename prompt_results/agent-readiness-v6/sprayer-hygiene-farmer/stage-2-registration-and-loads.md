# Stage 2 — Registration and loads

Machine and pesticide records: mode-of-action mapping, duplicate/cap handling,
quantity/shelf-life units, and the link between stored pesticide and real spray inventory.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Machine registration | `manage_sprayer action=register`, args `machineId`/`machine_id` | same single entry (`order 93.1`, `field_work`, `M/A/E`); provider schema keeps `machine_id` because the description says "register a machine" | case `register` | `registerSprayer(state, machineId, clock)` appends `{machineId}` when the machine exists, is delivered, is not already registered and the list is under `MAX_SPRAYER_MACHINES` (12) | none | `SprayerHygieneState.machines`; `assertSprayerHygieneState` requires ≤12 unique non-empty machine ids | status reports `registered` and `machines[]` | none | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`; `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState` | source-verified |
| Mode-of-action map | static table read by `recordSprayResidue` and changeover | all five catalog crop-protection SKUs | n/a | `PRODUCT_MODE` maps `herbicide-broadleaf→broadleaf`, `herbicide-grass→grass`, `insecticide-generic→insecticide`, `fungicide-generic→fungicide`, `fungicide-blight→fungicide` | completion of a spray (`applySprayWorkOrder`) | `residueMode` stored on the machine record; invariant rejects an unknown residue product | code-changeover `UNCLEANED_CHANGEOVER` | none | `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE`, `#productMode` | source-verified |
| Pesticide storage | `manage_sprayer action=inventory`, args `productId`, `quantityL`, `shelfLifeDays` (default 365) | same entry | case `inventory` resolves `unitCostCentsPerL` from the catalog product `base_price.amount_cents` and calls `inventoryPesticide` | appends `PesticideStorageRecord {productId, quantityL, expiryYearIndex, expiryDay, storedYearIndex, storedDay}` and posts `quantityL × price` to `crop_protection`/`cash` | none | `SprayerHygieneState.storage`; invariant checks non-empty product, positive quantity, expiry day 1..365 | status shows `productId`, `expiryDay`, `efficacy`; expired records alert | debit `crop_protection`, credit `cash` (no inventory lot, no NAV asset) | `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide`, `#storageEfficacyFactor`, `#PESTICIDE_STORAGE_CENTS_PER_L`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` | source-verified |
| Spray inventory consumption | `spray_field` → `createSprayWorkOrder` → `applySprayWorkOrderCore` | field work domain | `createSprayWorkOrder`; completion `applySprayWorkOrder` | consumes whole litres from `state.inventory` lots with the same product and unit `L`; `valueTaken` posts `crop_protection` debit and `inventory` credit | scheduler completion | `InventoryLotState` reduction; not linked to `PesticideStorageRecord` | inventory lots | balanced ledger posting | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` | source-verified |
| Unregistered machine | any `spray_field` booking with a machine not in `hygiene.machines` | n/a | `changeoverReason` | returns `undefined` (no gate) when the machine is absent; `recordSprayResidue` is a no-op for unregistered machines | booking and completion | nothing written | none | none | `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` (lines 282–285), `#recordSprayResidue` (236–240) | source-verified |

## Behaviour verified against the brief

- **Registration is opt-in.** The seam is absent at opening; `hygieneFor` returns `undefined`
  until the first `register`, and `registerSprayer` is the only creator.
- **Unregistered machines skip, not block.** `changeoverReason` returns `undefined` when the
  machine record is absent, and `recordSprayResidue` returns the input state. The code comment
  in `createSprayWorkOrder` states this explicitly ("unregistered machines skip the check").
- **Duplicates and caps.** A duplicate registration returns `ALREADY_CONTAINED`; the 13th
  machine returns `RECORD_CAP_EXCEEDED`. There is no unregister action.
- **Units.** `quantityL` is litres, matching the litre-priced products and litre inventory
  lots; `shelfLifeDays` is days. The catalog price is per litre.
- **Machine validation.** `registerSprayer` checks the machine exists and is delivered, but not
  that it is a sprayer or has the catalog `spray` capability (SHF-25).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Partial | One registration, but the provider schema narrows away `product_id`, `quantityL` and `shelfLifeDays` (SHF-21). |
| Reachable | Partial | Registration is reachable from the opening fleet's `sprayer_pull_60ft`; storage is reachable but unlinked to inventory truth. |
| Executed | Partial | Register and storage mutate state through real handlers; a second registration corrupts state (SHF-01). |
| Effective | Fail | Stored pesticide changes efficacy by product id without being consumed, and expiry is truncated (SHF-08, SHF-09). |
| Observable and recoverable | Partial | Status shows counts and per-product efficacy; no record ids, quantity, or removal path. |
| Settled and durable | Partial | Cash posts once and balanced; storage never expires out of state and survives year boundaries with the wrong expiry. |
| Repeatable and economical | Fail | Storage is a pure cost with a possible penalty and no benefit; registering has no reward (SHF-02). |

## Findings touching this stage

- **SHF-01 (Critical)** second `register` drops persisted `contaminationByMachine` and `boomSpills`.
- **SHF-08 (High)** storage is unlinked to spray inventory and never consumed.
- **SHF-09 (High)** expiry is truncated to the current crop year.
- **SHF-21 (High)** provider schema admits only a fraction of the handler arguments.
- **SHF-02 (High)** unregistered machines bypass the whole hygiene domain.
- **SHF-25 (Low)** registration accepts any delivered machine; `PRODUCT_MODE`'s comment says
  "four" products while the table has five entries.
