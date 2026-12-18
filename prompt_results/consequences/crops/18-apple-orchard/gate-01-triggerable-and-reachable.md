# Gate 01 — Triggerable and reachable

**Verdict: Partial.** Every block omission/late-care/bearing/removal scenario has a registered public
tool; frost/disease/chill exposure is reachable only through Night helpers or not at all, and the
default opening cannot afford a 40-acre block. Helper-only scenarios do not count as reachability.

Run identity as in `README.md` (seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365/730 days). No runtime probe.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_status`, `get_perennial_profiles` — all in `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, spread into `TOOL_REGISTRY` at `tools/registry.ts:159`. Hand-written `inputSchema` on every entry **except** `sell_perennial_fruit` (fallback generated). |
| Registration / availability predicate | `TOOL_REGISTRY` sorted immutable superset; `availableToolsForState` filters by phase (`'M/A/E'` or `'*'`) and domain prerequisites; `providerVisibleTools` hides gated placeholders. The perennial group has no extra availability predicate, so all nine are provider-visible in `M/A/E`. `lat.md/tool-catalog.md#Tool catalog` documents the 147–150.85 shared ordering. |
| Handler | Each `invoke` reads `fieldId`/`field_id`, `cropId`/`crop`, `trainingSystem`, `cropLoadPct`, `yieldScore` or `lotId`/`lot_id` via `stringArgAny`/`numberArg`, applies `perennialCapacityGate`, calls the engine helper, and charges owner hours on success. |
| Engine mutation | `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `recordBlockYield`, `sellPerennialFruitLot`, `removeBlock` in `engine/perennial-blocks.ts`. |
| Scheduler / Night caller | Care/harvest/sale/removal are **synchronous tool calls** (no work order). Night callers: `agronomy.ts:1370` → `winterInjuryStampedField`; `finance-system.ts:161` → `structuresWearNight`. `recordBlockSkippedYear` and `recordBlockDiseasePressure` have **no** caller. |
| Persisted state | `field.perennialBlock`, `field.lastPerennialHarvestYearIndex`, `field.lastPerennialRemovalYearIndex`, `state.structures[PERENNIAL-<fieldId>]`, `state.inventory[FRUIT-<fieldId>-<year>]`, ledger, `workedHoursToday`. |
| Observation / alert | `get_perennial_status`, `get_perennial_profiles`, `perennialBlockAlerts`, `perennialBlockView`, `perennialPaybackAlerts` in observation. |
| Recovery action | `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `disposePerennialFruitLot` via three outlets, `remove_perennial_block`. |
| Buyer / disposal gate | `sellPerennialFruitLot`: `bushelOnlyLotBlock`, `isFruitInstantSaleBasis`, `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `INVALID_SALE`; `removeBlock`: `lienSaleGuard`. |
| Ledger / NAV settlement | `postLedgerEntry` (balanced double entry, positive integers, optional `onceKey` unused here); NAV via `computeNav`/`forcedLiquidationNav` structures + inventory buckets. |
| Exact source symbol | `perennialBlockToolEntries` (registry file lines 138–707); `TOOL_REGISTRY` (`tools/registry.ts:159`); `isPerennialCropId` (`perennial-blocks.ts:264`); `isCatalogCropId` (`schemas.ts:92`). |
| Evidence class | source-verified (registry + engine); committed-artifact for generated schema. |

## Reachability by required scenario

| Scenario | Public path | Reachable? | Evidence / caveat |
|---|---|---|---|
| Establish a block | `establish_perennial_block {fieldId:'F-001', cropId:'apple', trainingSystem:'open_center'}` | **Partial** | Tool reaches `establishBlock`, but `72,000,000¢ > 10,000,000¢` cash → `INSUFFICIENT_FUNDS`; no `acres` argument (F2). `plant_crop` with `apple` is rejected by `isCatalogCropId`. |
| Missed prune | let dormancy days 350–70 pass without `prune_perennial_block` | **Yes** | No caller required for the omission; `perennialBlockFactor` applies ×0.85 at harvest. |
| Late prune | call `prune_perennial_block` after the wrap window | **Yes** | `pruneBlock` line 524 `PRECONDITION_FAILED`; `careWindowData` returns `nextOpenDay`. |
| Overload / missed thin | `thin_perennial_fruit {cropLoadPct:100}` or skip | **Yes** | `thinFruit` lines 579–606; overload term line 1486. |
| Juvenile harvest bypass | `harvest_perennial_block` at age <4 | **Yes (rejected)** | `harvestBlock` line 981 `NOT_BEARING`; no bearing/yield override argument exists on any tool. |
| Skipped harvest | let a bearing year finish without harvest | **Yes (state gap)** | `perennialBlockAlerts` harvest alert fires after day 160; no Night writer writes `recordBlockSkippedYear`. |
| Frost / winter exposure | Night cold settles into `winterInjuryStampedField` | **Partial** | Live caller `agronomy.ts:1370` reaches it; `blockWinterInjuryPctForCold` requires `clock.phase === 'night'`, `apple` in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` and hardiness −2 °C; no public tool directly requests injury (no invented damage). |
| Disease carry-over | none in season | **No** | `recordBlockDiseasePressure` has no caller; only replant succession consumes a persisted predecessor stamp. |
| Buyer refusal / disposal | `sell_perennial_fruit`, donation, processing, forced sale | **Yes** | Refusal at `sellPerennialFruitLot:1179`; the three outlets route refused fruit to `disposePerennialFruitLot` (F13 partially resolved). |
| Removal | `remove_perennial_block` | **Yes** | `removeBlock` guarded by structure presence and `lienSaleGuard`. |

## Gate verdict rationale

Gate 1 is **Partial**: the core care → harvest → sale → removal chain is fully reachable through
registered tools, but the block cannot be afforded in the default opening (F2), disease has no live
writer (F7), skip-year marking has no live writer (F6), and the chill requirement has no consumer
(F9). No helper-only scenario was counted as a live consequence.

Positive regression (P3-style): `get_perennial_status` before any purchase returns
`horizonWarning` and `paybackBeyondHorizon: true` for apple; no fake in-year sale is attempted.
Negative regression (N2): `plant_crop {cropId:'apple'}` is rejected by the catalog id guard and
`harvest_perennial_block` on the same-day block returns `NOT_BEARING`.
