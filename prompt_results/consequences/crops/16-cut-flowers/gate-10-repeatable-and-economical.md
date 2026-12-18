# Gate 10 — Repeatable and economical

**Gate verdict: Partially functional.** A second four-cut season terminates without a harness fault at the code level (no live fault found in static traces; **not runtime-probed**), replay guards are present, and support-cost evidence is separable from economic viability. But structural differences between paths and an unwired annual stand-life bound mean a "second season" can be obtained without replanting (F13), and support-cost/economics are conflated by the double-counted lot value (F5).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `create_planting_work_order`, `harvest_field`, `manage_storage action=hold_flowers`, `settle_florist_demand`, `end_day`/`end_phase` over 365/730 days; seeds 1/2/3. |
| Registration / availability | All relevant tools available by phase/domain; no flower-specific gating beyond cooler/crew gates described earlier. |
| Handler | `applyPlantCompletion`, `applyFlowerHarvestCompletion`, `applyZoneDECommit`, `advanceFieldCrop`, `flowerDemandHeadroom`, `settleFloristDemand`. |
| Engine mutation | New stand (`createFlowerCuttingState` cuts=0), four cut completions, four lot ids (`-cut1..4`), settlement rows per day, inventory/decay at Night. |
| Scheduler / Night caller | Per-tick `createAgronomySystem`, Night decay/cooler/notice passes; day-365 `flowerCutCycleForYear` normalisation. |
| Persisted state | `fields[].cropStand`, `fieldHistory`, `inventory`, `extendedSystems.flowerDemand/flowerCutLabour`, `ledger`, `structures`. |
| Observation / alert | `get_field_status`, `get_flower_enterprise_budget`, `get_notices`, `get_nav_breakdown`. |
| Recovery action | Replant, re-cool, settle, dispose. |
| Buyer / disposal gate | Demand cap, cull exclusion, once-per-day, paid disposal. |
| Ledger / NAV | Balanced postings; NAV from `computeNav`; terminal basis from `scoreFarmRun`. |
| Evidence | **source-verified** for code-level determinism guards; **not runtime-probed**. |

## Second-season trace (static, 730 days)

1. **Clean planting** — `applyPlantCompletion` refuses a second plant on an occupied field unless `replant === true` and the stand is `failed`/`replantRecommended` (`:794-803`). A successful year-1 final cut clears the stand (`crop-completion.ts:1614-1615`), so year 2 requires a new planting work order and a fresh seed charge — the clean path.
2. **Four cuts** — each in-window completion increments `cutsThisYear` 1→4 (`crop-completion.ts:1641`); `flowerHarvestReady` rejects a fifth (`:139`). `assertFlowerCutRolloverReplay` pins the zoned caller (`crop-zones.ts:1137-1154`).
3. **Boundary** — at day 365 night, a *surviving* annual stand is renewed (`cut counter → 0`, new cycle year) because `advanceFieldCrop` expires only perennials (`crop-completion.ts:1871-1895`); this yields a second four-cut season from one planting (F13).
4. **Demand** — `floristDemandCapBunches` is seeded by `uniform(flowerDemandSeed, 'marketing', yearIndex, 'florist-demand:${cropId}', 0)` (`flower-enterprise.ts:430-445`), so year 2 draws a fresh 120–480 bunch cap; prior-year settlements remain in state but are filtered by `yearIndex` in headroom (`:454-460`).
5. **Termination** — no static harness fault found: all flower settlement helpers validate safe integers and throw `RangeError`/`TypeError` on invalid inputs rather than silently minting (e.g. `createFlowerCuttingState:168-175`, `advanceFlowerQuality:156-158`, `disposeFlowerLot:714-716`). **This is a static claim only; the harness was not executed.**

## Guard-path failures (fail safely, static)

- Out-of-window/exhausted cut → whole field throws and zone skips (`crop-completion.ts:1402-1412`, `crop-zones.ts:1011-1015`).
- No cooler → whole field pauses order with `COOLING_REQUIRED` and keeps stand (`crop-completion.ts:1459-1491`); zoned path **does not check** (F3).
- No qualified cutter/PPE → whole field refuses to mint (`crop-completion.ts:1518-1541`); zoned path posts cash and proceeds (F4).
- Over-capacity hold → `COOLER_FULL` rejection (`storage.ts:1804-1806`); whole-field harvest bypasses capacity (F2).
- Cull / failed-holding / over-capacity sale → refusal codes with enabling tools; but second outlet bypasses two of these (F16/F17).

## Support-cost evidence (separate from viability)

Live, sourced cost lines in `flowerEnterpriseBudget.costStack` (`flower-enterprise.ts:793-925`): labour from `flowerCutLabour.postings` plus `labor` ledger debits; cooler capital + daily `utilities` debits allocated across both flower crops by bunch activity (`allocateCents:290-319`, `flowerCoolerAllocation:350-368`); packing from value-added batches; cull loss from `Flower disposal:` postings. Every row carries `ledgerPostingIds` or `labourPostingKeys` provenance. This is **support-cost evidence**, not proof that the enterprise is profitable.

## Economic viability caveat

No seed-1/2/3 dispatch was executed, so no realised revenue, NAV or margin is reported. Source-derived magnitudes only: 12,000 bunch/ac × 650 ¢ = 780,000 ¢/ac reference gross; seed 45,000/ac × 8 ¢ = 360,000 ¢/ac; cooler 400,000 ¢ + ~1,100 ¢/day operating; florist cap 120–480 bunches/day versus thousands of bunches on hand. `lat.md/flowers.md:17` marks all flower economics `estimate`/`low` provenance — provisional, not calibrated buyer quotes. The double-counted leftover value (F5), the free zoned valuation premium (F7), and the free second annual stand (F13) all distort any source-derived margin; **economic viability remains Not verifiable** in this audit.

## Per-entity verdict (gate 10)

| Entity | Repeatability/economy verdict |
|---|---|
| Crop | Deterministic replay guards present; timing/heat/weather live; economics provisional. |
| Stand | Four-cut cycle repeatable; fifth cut refused; annual stand life unenforced (F13). |
| Bunch lot | Night decay/replay idempotent; valuation path-dependent (F5/F7). |
| Florist outlet | Per-day settlement replay-stable in one tool; second outlet non-comparable (F16/F17); viability not verified. |
