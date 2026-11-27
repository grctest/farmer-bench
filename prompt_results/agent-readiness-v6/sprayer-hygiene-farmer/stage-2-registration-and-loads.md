# Stage 2: Registration and loads — sprayer-hygiene-farmer

## Stage verdict

Partially functional (registration/record caps real; machine and inventory truth gaps — source-verified)

## Scope

`manage_sprayer action=register`/`inventory`: mode-of-action mapping, caps, quantity/shelf-life units and the link between stored pesticide and spray inventory.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` single entry (`field_work`, M/A/E), register/inventory actions | source-verified |
| Provider schema / fallback / aliases | Fallback JSON lists `machineId`, `productId`, `quantityL`, `shelfLifeDays`, `legal`, `apiaryId` for `manage_sprayer` | source-verified |
| Dispatcher validation | Dispatcher validates shape/keys; unknown product mode, non-positive quantity, absent seam, cap overflow are typed rejections | source-verified |
| Handler | `registry/sprayer-hygiene.ts` register/inventory → `registerSprayer`, `inventoryPesticide` | source-verified |
| Engine mutation | `PRODUCT_MODE` maps catalog products to MOA; records are bounded (`MAX_SPRAYER_MACHINES=12`, `MAX_STORAGE_RECORDS=24`) and stored on the optional seam | source-verified |
| Scheduler / Night caller | No Night caller for registration/inventory; expiry is evaluated lazily by `storageEfficacyFactor` at spray completion | source-verified |
| Persisted state / invariants | `assertSprayerHygieneState` validates record counts, ids, expiry bounds and MOA values | source-verified |
| Observation / alert | `sprayerHygieneAlerts` reports expired stock; status publishes per-product efficacy | source-verified |
| Ledger / NAV / scoring | No ledger posting on register/inventory (`costCents:0`); efficacy later changes spray settlement value | source-verified |

## Positive path

Registering a real sprayer creates an empty residue record; inventorying a catalog pesticide with a shelf life stores an expiry date and status reports efficacy 1 while fresh.

## Negative / guard path

Empty id, duplicate registration, unknown product, non-positive quantity or a full record cap returns a specific code with no state change; fictitious machine id is currently accepted (M-36-1) and stock is currently free (M-36-2).

## Exact source citations

- src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE#registerSprayer#inventoryPesticide#storageEfficacyFactor
- src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-36-1 (Medium)** — Register does not validate a real machine.
- **M-36-2 (Medium)** — Storage is free and only first record's expiry is used.
