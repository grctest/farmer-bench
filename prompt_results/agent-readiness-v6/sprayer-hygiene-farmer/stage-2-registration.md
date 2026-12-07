# Stage 2 — Registration and loads

Register sprayer machines and pesticide storage records; trace mode-of-action
mapping, caps, units, and the link between stored pesticide and spray inventory.

## Tools

- `manage_sprayer action=register` / `action=inventory` (`M/A/E`)
- Engine: `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`,
  `#inventoryPesticide`, `#PRODUCT_MODE`, `#productMode`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `register`/`inventory` handled in the single `manage_sprayer` entry | source-verified |
| Reachable | register requires a delivered machine; inventory requires an existing hygiene seam (first register creates it) | source-verified |
| Executed | `registerSprayer` writes machine record; `inventoryPesticide` posts a priced storage lot | source-verified |
| Effective | Machine is added to the hygiene domain; storage record feeds `storageEfficacyFactor` | source-verified |
| Observable | `status` lists machines and storage | source-verified |
| Settled/durable | Persisted on `extendedSystems.sprayerHygiene`; storage never decremented | source-verified |
| Repeatable | Duplicate register returns `ALREADY_CONTAINED`; cap 12 machines / 24 storage records | source-verified |

## Trace

- **Tool/schema:** `register` at `src/farmbench/tools/registry/sprayer-hygiene.ts:46-65`;
  `inventory` at `:149-184`. Aliases: `machineId`/`machine_id`, `productId`/`product_id`.
- **Handler:** `registerSprayer` `src/farmbench/engine/sprayer-hygiene.ts:192-226`;
  `inventoryPesticide` `:808-864`.
- **Engine mutation:** `registerSprayer` rebuilds `SprayerHygieneState`; `inventoryPesticide`
  appends a `PesticideStorageRecord` and posts `crop_protection`/`cash` via `pay`.
- **Mode mapping:** `PRODUCT_MODE` covers 5 catalog products (`:18-24`); unknown products
  yield `undefined` mode.
- **Registration opt-in:** with no hygiene seam the changeover gate is a no-op
  (`changeoverReason` returns undefined when no machine record) — unregistered machines
  skip hygiene, as documented.
- **Unit/shelf-life:** `inventoryPesticide` sets `expiryYearIndex = clock.yearIndex` and
  `expiryDay = min(365, day + shelfLifeDays)` (`:839-849`) — see M-36-4.

## Findings touching this stage

- **H-36-3** (register drops `boomSpills` and `contaminationByMachine`).
- **H-36-2** (storage not linked to spray inventory).
- **M-36-4** (expiry clamped to the current year).

## Assessment

**Partially functional.** Registration works and is bounded, but re-registration
corrupts sibling hygiene records, and stored pesticide is a parallel cosmetic ledger
that no spray consumes.
