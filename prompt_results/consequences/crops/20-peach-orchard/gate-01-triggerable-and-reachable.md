# Gate 1 — Triggerable and reachable

**Verdict: PARTIAL** (source-verified; runtime not re-probed).

The peach block is reachable through the public tool registry on every live path (establish, prune, thin, harvest, sell, record advisory yield, remove, status, profiles). Two named consequence triggers, however, are not reachable through any public action: in-season stand disease (`recordBlockDiseasePressure` has zero callers) and an immediate skipped-harvest marker (`recordBlockSkippedYear` has zero callers; a later harvest backfills it).

## Trace tuple

- **Public tool / action and schema.** All in `perennialBlockToolEntries` (`src/farmbench/tools/registry/perennial-blocks.ts:140`, registered in `src/farmbench/tools/registry.ts:160`): `establish_perennial_block` (order 146.6, required `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`), `prune_perennial_block` (146.7, required `fieldId`), `thin_perennial_fruit` (146.8, required `fieldId`, `cropLoadPct`), `harvest_perennial_block` (150.5, required `fieldId`), `sell_perennial_fruit` (150.55, **no explicit inputSchema** — fallback keys only, see F12), `record_block_yield` (150.6, `fieldId`, `yieldScore`), `remove_perennial_block` (150.7, required `fieldId`), `get_perennial_profiles` (150.85, read-only), `get_perennial_status` (150.8, read-only).
- **Registration and availability predicate.** Entries are merged into `TOOL_REGISTRY` at `registry.ts:160`; `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts:152`) gates the care/harvest/sell/remove tools to `M/A/E` and the two status tools to `*`. No state predicate hides them; `establish_perennial_block` is callable at any phase it is listed for and validates `isPerennialCropId` / `isTrainingSystem` itself.
- **Handler.** `perennialBlockToolEntries[].invoke` maps names to `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield(state, …, true)`, `removeBlock`.
- **Engine mutation.** See gates 2 and 9. Establishment adds the `perennialBlock` record and `PERENNIAL-<fieldId>` structure; prune/thin patch stamps and post ledger; harvest adds `FRUIT-<fieldId>-<year>` and a yield record; removal deletes block + structure and posts salvage.
- **Scheduler / Night caller.** `winterInjuryStampedField` runs inside the Night agronomy pass (`src/farmbench/engine/agronomy.ts:1402`, persisted at `agronomy.ts:2115`); `structuresWearNight` runs on `clock.day % 30 === 0` (`src/farmbench/engine/finance-system.ts:159` → `finance/structure-wear-night.ts:15`). There is no dedicated Night job for perennial care, so missed prune/thin is passive (state persists; factor penalises at next harvest).
- **Persisted state.** `FieldState.perennialBlock`, `FieldState.lastPerennialHarvestYearIndex`, `FieldState.lastPerennialRemovalYearIndex`, `FieldState.fieldHistory`, the `PERENNIAL-<fieldId>` structure, inventory lot `FRUIT-<fieldId>-<year>`, ledger, and `extendedSystems.wellbeing.workedHoursToday`.
- **Observation / alert.** `perennialBlockAlerts` (`perennial-blocks.ts:1872`) feeds `buildObservation` through `observe-views.ts:7612`; `perennialBlockView` feeds `get_field_status` (`observability.ts:611`), `get_perennial_status` and `observe-alerts.ts:4372`.
- **Recovery action.** `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `disposePerennialFruitLot` (via donation/processing/forced-sale refusal paths), `remove_perennial_block`.
- **Buyer / disposal gate.** `FRUIT_REFUSED_GRADES` (`['sample']`) refusal, `isFruitInstantSaleBasis` relabel guard, `bushelOnlyLotBlock` flower-only guard, `lienSaleGuard`, and `disposePerennialFruitLot` 2,500¢ disposal.
- **Ledger / NAV settlement.** `postLedgerEntry` for establish (equipment/cash), prune/thin (labor/cash), sale (cash/crop_sales), disposal (losses/cash), removal (cash/equipment); structure value in `scoring.ts` `structures` bucket.
- **Exact source symbols.** `perennialBlockToolEntries`, `isToolAvailableInPhase`, `establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock`, `sellPerennialFruitLot`, `recordBlockYield`, `removeBlock`, `perennialBlockAlerts`, `perennialBlockView`, `winterInjuryStampedField`, `structuresWearNight`.
- **Evidence class.** source-verified.

## Reachable failure classes

| Failure | Reachable? | Public trigger |
|---|---|---|
| Missed pruning | yes | Do not call `prune_perennial_block` in a dormant season; `perennialBlockFactor` reads the missing season stamp |
| Missed thinning | yes (but inert, F1) | Do not call `thin_perennial_fruit`; load stays at the 60 % target so no penalty |
| Overload | yes | `thin_perennial_fruit cropLoadPct: 61..100` inside days 90–150 |
| Late / out-of-window care | yes (rejected) | Call outside 350–60 / 90–150 → `PRECONDITION_FAILED` |
| Skipped harvest | yes | Do not call `harvest_perennial_block` in a bearing year; alert only (F2: marker deferred) |
| Frost / winter injury | yes | Night agronomy `winterInjuryStampedField` on a night cold below seasonal hardiness |
| Disease carry-over | **partly** | Replant succession only; `recordBlockDiseasePressure` has zero callers (F5) |
| Poor storage | **no** | No cooler/holding seam on fruit lots (F9) |
| Buyer refusal | **partly** | Only `sample` grade is refused; sound grades have no buyer refusal (F10) |
| Removal / capital exit | yes | `remove_perennial_block` on an unpledged structure |

## Gaps carried by this gate

- F1 (skipped thin unpenalised), F2 (`recordBlockSkippedYear` zero-caller), F5 (disease accrual zero-caller), F9 (no cold chain), F10 (buyer refusal gap), F12 (`sell_perennial_fruit` implicit schema).
