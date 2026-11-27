# Stage 3 — Ration and nutrition: good and bad

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-09, Observable ✓, Settled ✓, Repeatable ✓). Findings: HB-09 (regrowth cut is a nectar haircut), HB-12 (water arg validation).

## Public tool/action and exact schema

| Tool / action | Schema |
|---|---|
| `manage_bees action=feed` with `colonyId`, `inventoryLotId`/`lot_id`, `quantityKg`/`quantity` | Generated closed `manage_bees` schema; `quantity_kg → quantityKg` and `lot_id → inventoryLotId` mirrored at `registry-types.ts:239,294-315` |
| `manage_bees action=water` with `colonyId`, `quantityL` | `quantity` is mirrored to `quantityL` when `action === 'water'` (`registry-types.ts:304-314`); `quantityL` present in `COMMON_TOOL_ARG_KEYS:493` |
| `manage_bees action=harvest` (removes supers) and `manage_forage`/field-work cut (removes nectar source) | Forage-cut writers at `engine/forage.ts:284-285` and `tools/registry/field-work.ts:1100-1101` |

## Registration and availability predicate

`manage_bees` sole registration at `tools/livestock/apiary.ts:41-53`, no state predicate; input syrup and mite-treatment products come from the catalog (`apiary.json` `supplies` sugar-syrup/mite-treatment) and must exist as inventory lots. `manageBeesFeed` validates `product.category === 'bee_supply'` and `base_price.unit === 'kg'` (`registry-livestock-bees-actions.ts:253-266`).

## Handler

`manageBeesFeed` (`registry-livestock-bees-actions.ts:237-372`) requires a live colony, a matching syrup lot, a positive safe-integer `quantityKg` no larger than lot quantity, computes pro-rata `valueCents`, debits the lot, increments `syrupReserveKg`/`syrupReserveValueCents` and `valueCents`, posts `apiary` debit / `inventory` credit (`:345-357`), and publishes `feedEtaTicks` (`:323-344`). `manageBeesWater` (`:374-405`) writes `waterL` capped at 300 with no cash posting (HB-12).

## Engine mutation

- Winter ration: catalog `winter_feed_target_kg: 15`, nectar season days 60–240, daily nectar `0.08 kg` (`apiary.json`); `winterFeedRationKg` (`bees.ts:76-82`) resolves the single winter-feed basis used by tick, feed tool and ETA.
- Daily tick draws honey first, then syrup, accumulating `winterFeedDeficitKg` (`bees.ts:1101-1129`); `settleApiaryWinterAndStorage` (`engine/bees-winter-storage.ts:13-143`) reduces health/population by the deficit fraction at day 365 night and day 60 night (`:55-69`), and applies `WINTER_STARVATION_HEALTH_PER_TICK = 0.25` plus 0.2%/tick population loss for up to `WINTER_STARVATION_GRACE_TICKS = 28` ticks when feed ETA hits zero in winter (`:76-87`, constants at `bees.ts:56-59`).
- Nectar is gated by `inNectarSeason`, queen status, contract reservation, placement/bloom multipliers, siting hazard and water factor (`bees.ts:962-997`).
- **Partial mechanic (HB-09):** `bloomBonusForField` (`apiary-quality.ts:700-744`) returns `nectarMultiplier: 0.7` for a cut inside `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` (`:691-692`), reaching colony honey via `bees.ts:940-959` but not imposing immediate starvation or mortality; the lethal deficit settlement only runs at the two seasonal checkpoints.

## Scheduler / Night caller

`createApiarySystem` runs the ration/starvation settlement every tick (`systems.ts:187-189`, `tick.ts:33`). Feeding and watering are synchronous tool mutations; no work order or capacity binding (HB-04).

## Persisted state and invariants

`syrupReserveKg`, `syrupReserveValueCents`, `winterFeedDeficitKg`, `beeFeedTicksRemaining`, `starvationTicks`, `colony.honeyKg` and `colony.waterL` persist in `state.apiary`; bounds are checked at `invariants-livestock.ts:282-299` and `:317-319`. Inventory lot decrements are integer-quantity checked by the canonical invariants hub (`invariants.ts:89-119`).

## Observation / alert

`apiaryAlerts` publishes `apiary:feed` when ETA < 56 ticks (4×14) and `apiary:water` when the reserve is under 1 L (`bees.ts:639-647,692-702`); `get_apiary_quality` reports `beeFeedTicksRemaining` (`foundation.ts:584-594`); feed results echo `feedEtaTicks`, `winterRationKg` (`registry-livestock-bees-actions.ts:361-370`).

## Ledger / NAV settlement

Feeding transfers value from `inventory` into the `apiary` asset (balanced posting at `:345-357`); winter syrup consumption posts `Bee winter feed` `feed` debit / `apiary` credit (`bees.ts:1292-1311`) and updates `finance.cashCents` only for pollination revenue, not feed (feed is an inventory draw). NAV `apiary` bucket includes `syrupReserveValueCents` (`bees.ts:1178-1204`, `scoring.ts:552`).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | `quantityKg`/`quantityL`/`lot_id` aliases in closed schema + normalizer | source-verified |
| Reachable | Pass | Matching bee-supply inventory lot required; rejection is non-destructive | source-verified |
| Executed | Pass | Feed mutates lot + colony + ledger; tick consumes stores | source-verified |
| Effective | Partial | 15 kg target and syrup survival are live; 45-day cut only cuts nectar 30% (HB-09) | source-verified |
| Observable + recoverable | Pass | Feed ETA and water alerts with enabling tools | source-verified |
| Settled + durable | Pass | Inventory→apiary transfer, feed ledger posting, bounds survive tick | source-verified |
| Repeatable + economical | Pass | Repeated feeds accumulate reserves; winter ration single-sourced | source-verified |

## Findings

HB-09 (Medium), HB-12 (Low). See `findings-and-fixes.md`.
