# 09 — Failure modes and recovery

## Scope

Enumerate a field with a standing crop, the 20-site cap, insufficient cash, a
duplicate settlement, a caller-supplied kWh, storm damage and a missing enabling
tool. Verify each rejection is specific, non-destructive and recoverable
without minting cash.

## Failure and recovery matrix

| Scenario | Code returned | Specific data | Non-destructive | Recovery path | Evidence |
|---|---|---|---|---|---|
| Field with live `cropStand` | `FIELD_HAS_CROP` | `enablingTool: 'terminate_crop'` | yes — returns original state | terminate the crop, then convert | source-verified (`diversified-enterprises.ts:836-841`) |
| Field already converted | `ALREADY_CONVERTED` | — | yes | none needed | source-verified (`:842`) |
| Field occupied by another enterprise | `FIELD_OCCUPIED` | `fieldId`, `reason`, `enablingTool: 'get_field_status'` | yes | free the enterprise (e.g. terminate lease / pasture) | source-verified (`:844-864`) |
| 20-site cap reached | `RECORD_CAP_EXCEEDED` | — | yes | `retire_enterprise {target:'energy'}` frees the set | source-verified (`:869-871`) |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `requiredCents`, `cashCents`, `maxLineCents`, `minStageAcres`, `enablingTool: 'borrow_operating_line'` | yes — no ledger post | borrow operating line or stage fewer acres | source-verified (`:874-895`) |
| Duplicate settlement | `ALREADY_SETTLED` | — (0 cash) | yes | none; a new year is needed | source-verified (`:1080-1085`) |
| Settlement before day 365 | `NOT_DUE` | `settlementDueDay: 365`, `currentDay`, `enablingTool` | yes | wait for day 365 (or Night pass) | source-verified (`:1087-1099`) |
| No energy sites | `NO_ENERGY_SITES` | `enablingTool: 'convert_field_to_energy'` | yes | convert a field | source-verified (`:1074-1079`) |
| Caller-supplied kWh/price to export tool | `OK` (values ignored) | `ignoredArgs: ['priceCents','tariffCentsPerKwh','exportKwh',…]` | yes | use state meter; no override possible | source-verified (`diversification.ts:126-171`) |
| Caller-supplied kWh/price to `settle_energy_contracts` | `OK` (args unread) | handler takes `state` only | yes | — | source-verified (`diversification.ts:289-334`) |
| Lien on an energy site | `SALE_REQUIRES_LIEN_RELEASE` | offending `siteId`/`reason`/`enablingTool` | yes | pay/release lien | source-verified (`:1100-1115`, `:84-121`) |
| Storm damage | condition and `resaleValueCents` fall | `stormDamagePct`, `cause` | money not minted | `repair_structure` restores condition (`machinery-repair.ts:502`) | source-verified (`infrastructure-assets.ts:1495`) |
| Missing enabling tool (e.g. export with 0 kWh) | `NO_POWER_EXPORT` | `enablingTool: 'settle_energy_contracts'` | yes | settle contracts first | source-verified (`power-system.ts:783-793`) |
| Grid down at export | `GRID_DOWN` → tool surfaces `PRECONDITION_FAILED` | `enablingTool: 'get_power_status'` | yes — meter intact | wait for grid restoration | source-verified (`power-system.ts:764-779`) |

## Storm damage recovery

`applyStructureWeatherDamage` lowers `condition` by the calibrated severity and
recomputes `resaleValueCents` (via `applyStructureConditionWrite`). The next
settlement's `energyCapacityFactor` drops correspondingly. No cash is minted:
the write-down only reduces NAV and future generation. Recovery is a paid
`repair_structure` call, which restores condition through the same write.

## Known recoverability weakness

- **Same-day retire → reconvert** returns `ALREADY_CONVERTED` because the new
  site id reuses the retired id and the lifecycle once key collides (**SO-04**,
  Medium). Recoverable next day or with a different acreage, but hidden from
  the agent.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Every rejection code is specific and registered | source-verified | `tools/tool-codes.ts` (all codes present) |
| Rejections return the original state and post nothing | source-verified | early returns before `postLedgerEntry` |
| Caller kWh/price cannot influence export or contract settlement | source-verified | `diversification.ts:126-171`, `:289-334` |
| Storm damage is a NAV/generation consequence, not a money mint | source-verified | `infrastructure-assets.ts:1495-1545` |
| Storm damage is recoverable via `repair_structure` | source-verified | `machinery-repair.ts:502` |
| Same-day retire → reconvert is blocked (SO-04) | source-verified | `:550-570`, `:1640-1800` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **failures are specific, non-destructive and mostly recoverable**;
  one Medium recoverability gap (SO-04)
