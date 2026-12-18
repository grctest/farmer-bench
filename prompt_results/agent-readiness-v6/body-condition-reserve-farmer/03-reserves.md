# Stage 3 — Reserves (`manage_livestock action=reserves`, feed/water top-ups, quality, freeze, valuation)

**Stage verdict: Partially functional.** Reserve quality, cover-day projection, freeze effects and nominal feed valuation are live and consistent between tick and observation. Feed/water top-up handlers mutate real inventory/reserve state and post balanced ledger entries. However, the two herd-mutation tools fail the Exposure gate (BC-04): their exported schemas do not declare `herdId`/`herd_id`, so a schema-only agent cannot address a herd or issue a water fill.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | **Fail** | `manage_livestock` is a single registration (`tools/livestock/livestock.ts:89-101`, order 81, phase M/A/E, `available: livestock>0`, `prerequisite:'livestock'`) whose description advertises reserve/feed/water actions. `manage_water` is a second single registration (order 81.2) forwarding to `manageLivestock` with `action:'water'`. `exportToolSchemas()` shows **neither** declares `herdId`/`herd_id`; `manage_water` also omits `quantityL` (BC-04). `manage_livestock action=reserves` is an action string, not a separate tool. |
| Reachable | Pass | Both tools gated on `state.livestock.length>0` + `prerequisite:'livestock'`. Feed requires a backing kg inventory lot and a working water source (`stockWaterOutage` → `WATER_EMPTY`); water fill requires an installed, non-failed `water_system` structure and is capped at one current-day need (1.5× in drought). These are real, discoverable prerequisites. |
| Executed | Pass | `manageLivestock` dispatch chain: `LIVESTOCK_ACTION_HANDLERS` for `feed`/`water`, `manageLivestockDepth` for `reserves` (`registry-livestock.ts:399-423`, `registry-livestock-depth.ts:216-242`). Normalization/validation in `runner/dispatcher.ts:1361-1381`; `runner/tool-validation.ts#validateToolArgs`. |
| Effective | Pass | `feedLivestock` debits inventory lots, credits `feedReserveKg`/`feedReserveValueCents`, stamps `feedQuality.qualityScore` from value/kg (`registry-livestock.ts:892-969`); `waterLivestock` credits `waterReserveL`, sets quality/frozen/heated/trough stamps (`:2463-2505`); `reserveQualityReport` computes usable shares and cover days from the same math the tick consumes. |
| Observable / recoverable | Pass | `manage_livestock action=reserves` returns the full `reserveQualityReport`; `get_herd_status` publishes `reserves`, `water`, feed cover; `get_observation` publishes `reserveAlerts` (low feed quality, frozen water, under-one-day cover) with enabling tools. Rejections are specific (`INSUFFICIENT_INVENTORY`, `FEED_HOLD`, `WATER_EMPTY`, `PREREQUISITE`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` with `maximumFillL`). |
| Settled / durable | Pass | Feed debit posts `inventory`/`feed` or `feed`/`inventory` ledger pair; water test/treat/thaw/repair post balanced `professional_fees`/`utilities`/`repairs` ↔ `cash` entries; `finance.cashCents` is re-derived from the ledger (`accountBalanceCents`). Inventory and herd reserves are invariant-checked (`invariants.ts`, `invariants-livestock.ts:536-545`). |
| Repeatable / economical | Pass | A second fill is bounded by `maximumFillL` (current-day need minus held); over-fill is rejected without mutation. Winter top-ups charge consumed value only (`finalizeHerdTick` feed posting). |

## Complete trace

- **Public tool / action and exact schema (source-verified).** `manage_livestock` accepts `action:'reserves'|'feed'|'water'` plus `herdId`, `quantityKg`/`quantityL`, `inventoryLotId`, `components`, `tMinC`, `heatedWater`, `waterAction`, `troughSpaces`, `flowLpm`. Exported provider schema currently admits `action`, `quantityL`, `waterAction` (and common keys) but **not** `herdId` (BC-04). `manage_water` accepts the same water action surface by forwarding `action:'water'`; exported schema admits `action`, `waterAction` only (BC-04). `manage_forage action=budget|status` (orders 24.85) is the recovery-stage read/write (stage 6).
- **Registration / availability predicate.** `livestockToolEntries` orders 81 and 81.2 (`livestock.ts:88-199`); both `available: state.livestock.length>0`, `prerequisite:'livestock'`, phase M/A/E. `reserves` is not a separate registry entry — it is an action of the one `manage_livestock` entry, and `MANAGE_LIVESTOCK_ACTIONS` advertises it (`registry-livestock.ts:3611`).
- **Handler.** `manageLivestock` (`registry-livestock.ts:251-425`); `manageLivestockDepth` reserves branch (`registry-livestock-depth.ts:216-242`); `feedLivestock` (`:513`), `waterLivestock` (`:2083`).
- **Engine mutation (source-verified).**
  - `reserveQualityReport` (`livestock-reserves.ts:295-377`): `feedQualityFromValue(valuePerKg)` with `NOMINAL_FEED_VALUE_CENTS_PER_KG=30` (`:61`, `:66-80`); `waterFreezeFraction(tMinC, heated)` (`:100-110`); usable quantities and `feedDaysRemaining`/`waterDaysRemaining` from `reserveCoverageDays` (`:272-292`); alerts for low quality / frozen / <1-day cover.
  - `feedLivestock`: lot validation (kg unit, ration allowed, quarantine guard), integer `quantityKg`, component debits, `creditedKg` after sorting waste, `feedReserveKg/ValueCents` credit, `feedQuality` stamp, balanced ledger, care task.
  - `waterLivestock`: watertest (`waterQualityFromTest`), treat, thaw (sets `frozenFraction:0`, `heated:true`), repair, and `fill` capped at `dailyNeedL - heldWaterL`.
  - `updateLivestock` (`livestock.ts:186-342`) consumes only the usable share: frozen/undrinkable water stays in the physical reserve while reduced sufficiency affects production, condition and mortality (`:240-269, :294-317`).
- **Scheduler / Night caller.** `createLivestockSystem` → `advanceHerdForTick`; `herdSufficiency` (`livestock-tick-helpers.ts:259-384`) folds `winterTopUpKg` into usable feed and `waterAvailability` into drinkable water; `finalizeHerdTick` posts consumed feed value (`livestock-tick.ts:679-701`). `thermalReserveForHerd` recomputes freeze from night weather unless `heated`.
- **Persisted state / invariants.** `HerdState.feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `feedQuality`, `waterQuality`; `InventoryLotState` quantity/value. `assertLivestock` rejects negative/non-finite reserves; ledger balanced globally by `assertLedgerBalanced`.
- **Observation / alert.** `get_herd_status.reserves` (`foundation.ts:384-393`), `.water` (`:615-638`), `RESERVE_ALERT` alerts (`:552-559`); `herdDecisionProjection.nutrition` (`observe-alerts.ts:4156-4229`); `reserveAlerts` (`livestock-reserves.ts:792-860`) into `domainObservationAlerts`.
- **Ledger / NAV settlement.** `postLedgerEntry` (`engine/ledger.ts:150`), `accountBalanceCents`; feed consumption posts `feed` debit/`inventory` credit; water actions post their published fees; stored feed's nominal value is carried in `InventoryLotState.valueCents` and herd `feedReserveValueCents`, counted once in inventory NAV.
- **Exact source symbols (source-verified).** `livestockToolEntries`, `manageLivestock`, `MANAGE_LIVESTOCK_ACTIONS`, `manageLivestockDepth`, `#feedLivestock`, `#waterLivestock`, `livestock-reserves.ts#reserveQualityReport|#feedQualityFromValue|#waterFreezeFraction|#waterQualityFromTest|#reserveCoverageDays|#NOMINAL_FEED_VALUE_CENTS_PER_KG|#UNBOUNDED_DAYS_SENTINEL|#publishedReserveStatus`, `livestock.ts#updateLivestock`, `livestock-tick.ts#finalizeHerdTick`, `ledger.ts#postLedgerEntry`.

## Units and quality checks

| Quantity | Unit / authority | Source |
|---|---|---|
| Feed reserve | kg, integer-safe value cents; quality from value/kg (30¢/kg nominal) | `livestock-reserves.ts:61,66-80,295-377` |
| Water reserve | L; drinkable share = freeze × quality × sizing | `livestock-reserves.ts:100-110,327-354`; `water-operations.ts#waterSystemStatus` |
| Per-head need | catalog `daily_feed_kg_per_head` / `daily_water_l_per_head`; tick need is ¼ of daily per phase, cover-days report uses full daily need | `livestock-tick-helpers.ts:354-368`; `foundation.ts:390-392` |
| Drought water need | ×1.5 (`LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`) | `livestock-reserves.ts:63`; `livestock-tick-helpers.ts:355-356`; `registry-livestock.ts:2425-2433` |
| Unbounded cover | `Number.POSITIVE_INFINITY` → client sentinel 999 | `livestock-reserves.ts:282,379,729-731` |

## Notes / limitations

- Alert enabling tool `manage_water` is a real registered tool order 81.2 forwarding to `manageLivestock action=water`; the hint itself is valid (BC-01 family resolved). The defect is its **schema** not declaring the arguments needed to call it (BC-04).
- Thawing sets `heated:true` and `frozenFraction:0`; heating efficacy is then owned by `waterSystemStatus`/`thermalReserveForHerd` on later ticks. Whether a heater structure must be installed is enforced by `waterSystemStatus.heaterEffective` — not re-probed here.
- No runtime probe: top-ups were traced as state mutations and ledger postings, not executed.
