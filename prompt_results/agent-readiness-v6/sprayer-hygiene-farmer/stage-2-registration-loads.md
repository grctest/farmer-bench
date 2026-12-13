# Stage 2 - Registration and loads

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool | `manage_sprayer action=register` / `action=inventory` (`src/farmbench/tools/registry/sprayer-hygiene.ts:71-90,174-209`) |
| Phase | `M/A/E` |
| Engine | `registerSprayer` (`src/farmbench/engine/sprayer-hygiene.ts:192-227`), `inventoryPesticide` (`:808-865`) |
| Mode-of-action mapping | `PRODUCT_MODE` / `productMode` (`sprayer-hygiene.ts:18-29`) |
| Duplicate/cap handling | `ALREADY_CONTAINED` for a duplicate machine (`:206-208`), `RECORD_CAP_EXCEEDED` at 12 machines (`:209-211`) and 24 storage records (`:822-824`) |
| Quantity/shelf-life units | `quantityL` litres, `shelfLifeDays` days -> `expiryDay = min(365, day + shelfLife)` (`:835-847`) |
| Cost | catalog product base price per L passed by the tool (`registry/sprayer-hygiene.ts:178-180`), posted to `crop_protection`/cash (`sprayer-hygiene.ts:155-175`) |

## Opt-in behavior

Registration is opt-in: `recordSprayResidue` no-ops for an unregistered machine
(`sprayer-hygiene.ts:229-263`), and `createSprayWorkOrder`'s changeover check is
skipped for unregistered machines (`src/farmbench/tools/registry-work-orders.ts:1861-1864`
comment and `changeoverReason` returning undefined without a machine record).
Unregistered machines therefore **skip** hygiene rather than being blocked.

## Link between stored pesticide and spray inventory

There is no link. `inventoryPesticide` appends to
`extendedSystems.sprayerHygiene.storage`, while `spray_field` reserves and
consumes `state.inventory` lots bought through `order_input`
(`registry-work-orders.ts:1988-2020`). Stored-pesticide records are never
decremented by a spray and delivered inventory lots carry no expiry day
(`src/farmbench/engine/input-market.ts:1102-1112`).

## Caller-created storage

The storage quantity and shelf life come from the caller
(`registry/sprayer-hygiene.ts:176-177`); the price does not (catalog-derived).
A caller can therefore mint a storage record for a product it never bought, with
an arbitrary (year-clamped) shelf life.

## Findings

- **S36-R2 (High):** the storage-expiry mechanic is an optional parallel record,
  not the stock that sprays consume.
- **S36-R3 (Medium):** an unregistered machine has no changeover gate.

## Stage verdict

**Partially functional.** Registration is validated against a real delivered machine, but the storage/load seam does not represent real inventory.
