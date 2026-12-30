# Findings and fixes

Re-derived and runtime-probed on 2026-12-29 (seed `1`, bun 1.5.0) for
`prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md`.
Evidence: `source-verified` for every anchor; `runtime-probed` for stages 1–5 via
[probes/root-frost-cellar-probe.ts](probes/root-frost-cellar-probe.ts) and
[probes/root-frost-cellar-probe-output.json](probes/root-frost-cellar-probe-output.json).

## F1 — [High] Storage frost loss is gated on the seeded `frost` event, never on the night minimum

- **Where:** `src/farmbench/engine/agronomy.ts:1313-1317` (`const frost = isEventActive(state.events, 'frost', …)`)
  and `src/farmbench/engine/agronomy.ts:2409-2414`
  (`applyRootFrostExposure(inventory, { tMinC: weather.tMinC, active: frost, clock })`).
  The event is `src/farmbench/catalog/data/events/events.json:14` (`annual_probability: 0.18`,
  `duration_ticks: 4`) rolled in `src/farmbench/engine/events.ts:774-812`.
- **Evidence:** `night-without-frost-event` on seed 1, day 276, `tMinC = −6.8 °C`:
  quantity stays 1000, `storageLossPct` stays 0, 0 notices. `frost-event-coverage`: of 131 sub-zero nights
  on seed 1, **0** carry an active `frost` event; the same replay for seeds 1/2/3 gives 0/0/0 triggers and
  only 3 of seeds 1..30 ever trigger in year 0.
- **Impact:** the lens's documented behaviour ("0.5% per sub-zero degree … to unprotected root lots" in
  `lat.md/crop-operations.md`) never reaches a lot in a normal published-seed season.
- **Fix:** in `agronomy.ts:2409` pass a temperature-based gate, e.g.
  `active: weather.tMinC < 0 || frost` (keep `frost` for the standing-crop kill gate at `agronomy.ts:1313`
  and `crop-kill-gates.ts:205`). Add a Night-tick regression test that calls the dispatcher on a sub-zero day
  **without** a `frost` event and asserts the shrink/notice.

## F2 — [High] Uncontracted potato `sell_spot` returns an unregistered code and becomes `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/market-sale-paths.ts:31` (`NO_CONTRACT_CODE`), `:110-120`
  (`noContractRefusal`), `src/farmbench/engine/timing-curves.ts:1069` (`CONTRACT_SALE_STRICT_CROPS` includes
  `potato`, `pumpkin`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:675-687`
  (returns `code: settledPricing.refusal.code`).
- **Evidence:** probe `sell-counterfactual.exposedNoContractSell`:
  `{ ok: false, code: 'HARNESS_ERROR', data: { message: 'tool sell_spot returned unregistered result code NO_CONTRACT', harness: true } }`.
  The dispatcher (`src/farmbench/runner/dispatcher.ts:1615`) converts any unknown code into a harness fault,
  dropping the `enablingTool: 'sign_forward_contract'` hint.
- **Impact:** the profit stage's only root outlet emits a harness error (scored as a programming fault)
  whenever the agent has not pre-signed a buyer contract, instead of a clean refusal with the sign-contract
  hint.
- **Fix:** add `NO_CONTRACT` to the registered tool-result codes
  (`src/farmbench/tools/registry-types.ts` `ACCEPTED_TOOL_RESULT_CODES` / `src/farmbench/tools/tool-codes.ts`
  taxonomy) or map it in `markets-tool-sell-spot.ts:678` to a registered refusal code. Always include
  `enablingTool: settledPricing.refusal.enablingTool` in the refusal data. Add a dispatcher-level regression
  test asserting `harnessErrors` stays empty.

## F3 — [Medium] The frost notice points at `configure_root_store`, which cannot set clamp protection

- **Where:** `src/farmbench/engine/crop-quality.ts:538` (notice `enablingTool: 'configure_root_store'`),
  `src/farmbench/engine/observe-alerts.ts:5607` (`ROOT_FROST_EXPOSURE: 'configure_root_store'`),
  `src/farmbench/tools/registry/storage.ts:3487` (`configure_root_store` ignores `clampCondition` /
  `frostProtection`).
- **Evidence:** `configure_root_store-cannot-protect`: call returns `OK` and `clampCondition` remains `null`;
  `store_root_crop-ignores-protection`: returns `clampProtectionBasis: 'caller-request-ignored'` and
  `ignoredArgs: ['frostProtection','clampCondition']`. The working protection path is
  `manage_storage action=protect_clamp` (`storage.ts:289`).
- **Impact:** an agent following the alert spends its rounds on a no-op while the lot keeps losing bushels.
- **Fix:** change both `enablingTool` values to `'manage_storage'` (optionally
  `'manage_storage action: protect_clamp'`). Also make `configure_root_store` echo unhandled
  `clampCondition`/`frostProtection` in `ignoredArgs`, or route them through `protectClampPaid`.

## F4 — [Medium] Frost loss is charged twice on settlement

- **Where:** `src/farmbench/engine/crop-quality.ts:543-571` shrinks `quantity` and `valueCents` by
  `(1 - lossPct)` (per-unit value unchanged); `src/farmbench/engine/market-sale-paths.ts:201-223`
  (`rootStorageSettlementDock`) then subtracts `storageLossPct` again from the unit price in
  `settledLotPriceCents` (`market-sale-paths.ts:646-780`).
- **Evidence:** exposed 966 cwt × `effectivePriceCentsPerUnit` 1,156 (= 1,197 × 0.966) = 1,116,696 c;
  protected 1,000 cwt × 1,197 = 1,197,000 c. A 3.4% loss becomes a 6.7% revenue loss.
- **Impact:** the frozen settlement dock double-counts an already-shrunk lot, overstating the cost of frost
  and making the economics of the lens uncalibrated.
- **Fix:** track a settled-loss share on the lot (e.g. `storageQuality.settledLossPct`) and have
  `rootStorageSettlementDock` dock only `max(0, storageLossPct - settledLossPct)`; or compute the dock from
  the persisted value/quantity ratio so an already value-reduced lot is not docked again. Add a
  counterfactual test pinning total revenue loss ≈ stored loss share.

## F5 — [Medium] Storage orientation omits the temperature/condition/threshold the agent needs

- **Where:** `src/farmbench/engine/observe.ts:651-686` (`v6.rootLotQuality`).
- **Evidence:** probe `observation-keys.rootLotQuality` emits
  `{ id, cropId, grade, clampDays, clampHoldDays, frostProtected, storageLossPct, enablingTool: 'deliver_to_coop' }`.
  `holdingTempC`, `holdingRhPct`, `ventilationOn` and the clamp-condition string are persisted
  (`storage.ts:3453`) but not published; no `tMinC` / threshold / cold-night risk is attached. The
  `enablingTool` is `deliver_to_coop`, which is bushel-grain-only
  (`src/farmbench/tools/registry/community.ts:516-524`).
- **Impact:** a text agent cannot see the cellar temperature it set, the clamp condition, or the 0 °C
  threshold before a cold night — the orientation stage of the lens cannot be completed.
- **Fix:** add `holdingTempC`, `holdingRhPct`, `ventilationOn`, `clampCondition` to `rootLotQuality`; replace
  the coop hint with `manage_storage`; export `ROOT_FROST_THRESHOLD_C = 0` from
  `src/farmbench/engine/crop-quality.ts:496` and publish a `rootFrostRisk` row with the night `tMinC` and the
  previewed `rootFrostExposureLossPct`.

## F6 — [Low] `lat.md/environmental-systems.md` has no root-storage frost section

- **Where:** `lat.md/environmental-systems.md` (whole file; only manure, waste, safety, weather/physics and
  predation sections exist).
- **Evidence:** `rg "frost|root|cellar|clamp|storage" lat.md/environmental-systems.md` returns only passing
  references to manure storage and soil drainage; no section documents the root-cellar loss duty, the
  `ROOT_FROST_EXPOSURE` notice or clamp protection.
- **Impact:** the prompt cites this doc as the "storage conditions and loss duties" authority, but the
  mechanic is only described indirectly in `lat.md/crop-operations.md`.
- **Fix:** add a "Root storage and frost loss" section documenting `rootFrostExposureLossPct`,
  `applyRootFrostExposure`, `rootCellarConditionMultiplier`, `protectClampLot` and the `ROOT_FROST_EXPOSURE`
  notice.

## F7 — [Low] Sugar beet holding temperature is recorded but never priced

- **Where:** `src/farmbench/engine/crop-quality.ts:1527-1551` (`isPotatoRoot` gates the cellar multiplier);
  `src/farmbench/catalog/data/grain-handling.json` sugar-beet profile has
  `safe_storage_temperature_c: null`, `safe_storage_relative_humidity_pct: null`.
- **Evidence:** `rootCellarConditionMultiplier` is only consulted for potato; a sugar-beet lot passes the
  `configure_root_store` validation but has no band and no Night response to a 20 °C cellar. The
  `clampCondition` multiplier (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `crop-quality.ts:291`) does still
  apply.
- **Fix:** either document that sugar beet is cooling-band exempt, or add the catalog 4–10 °C / 90–95% RH
  band to `grain-handling.json` and drop the `isPotatoRoot` restriction.

## F8 — [Low] Default `clampHoldDays` disagrees with the published holding window

- **Where:** `src/farmbench/tools/registry/storage.ts:3202-3204` defaults `clampHoldDays` to
  `min(30, max(10, curingDays))` (14 for the probe lot), while `rootHoldingDays('potato')` in
  `src/farmbench/engine/crop-quality.ts:383-402` computes 11 days (midpoint of 168–336 h).
- **Evidence:** probe `store_root_crop` returns `clampHoldDays: 14` and `potatoHoldingWindow.windowDays: 11`.
- **Impact:** the `CLAMP_HOLD_EXCEEDED` alert (`observe.ts:688-702`, threshold 14) and the root-holding alert
  (`crop-quality.ts#rootHoldingAlerts`, threshold 11) give two different answers for the same lot.
- **Fix:** default `clampHoldDays` from `rootHoldingDays(lot.productId).days` (clamped into 10–30), not from
  `curingDays`.

## Notes

- `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` and
  `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` exist and resolve in the current
  tree but are not on the root-frost path. No finding for them here (the produce-grade ladder is a
  separate lens).
- Static anchors resolve: `rootFrostExposureLossPct`, `applyRootFrostExposure`,
  `rootCellarConditionMultiplier`, `postharvestProduceGrade`, `harvestGradeForCrop`,
  `INVENTORY_CARRY_RATE_PER_DAY` all exist and are exported, with production callers except the
  quality-of-life ones noted above.
- No no-op-only seam was found on the write path: with an active `frost` event the Night tick genuinely
  mutates quantity, value and grade. The unreachable gate (F1) is the blocker for the lens.

## Implementation status

Implemented and verified on 2026-12-30 (seed `1`, bun 1.5.0).

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 — frost loss gated on seeded `frost` event | High | Implemented and verified | `src/farmbench/engine/agronomy.ts` Night call now passes `active: frost \|\| weather.tMinC < 0` | `bun test tests/unit/engine/root-cellar-frost.test.ts` — `a sub-zero night without a frost event still shrinks an unprotected lot` PASS |
| F2 — unregistered `NO_CONTRACT` / missing enabling hint | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (registered in `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES`); `markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts` refusal data now carry `enablingTool` | `bun test tests/unit/engine/root-cellar-frost.test.ts` — `an uncontracted potato sell_spot returns NO_CONTRACT without a harness error` PASS (`harnessErrors` empty, `enablingTool: sign_marketing_contract`) |
| F3 — recovery hint points at non-protecting `configure_root_store` | Medium | Implemented and verified | `src/farmbench/engine/crop-quality.ts` `applyRootFrostExposure` notice; `src/farmbench/engine/observe-alerts.ts` `NOTICE_TOOL_BY_CODE.ROOT_FROST_EXPOSURE`; `src/farmbench/tools/registry/storage.ts` `configure_root_store` echoes `ignoredArgs` | `bun test tests/unit/engine/root-cellar-frost.test.ts -t "configure_root_store"` PASS; `bun test tests/unit/engine/p2-environmental-observability.test.ts -t "containment, clamp"` PASS |
| F4 — frost loss docked twice at settlement | Medium | Implemented and verified | `src/farmbench/engine/state/storage-state.ts` `settledLossPct`; `crop-quality.ts` shrink stamps; `market-sale-paths.ts` `rootStorageSettlementDock` subtracts the settled share | `bun test tests/unit/engine/root-cellar-frost.test.ts` — `frost loss is not double-docked at settlement` PASS |
| F5 — storage orientation omits conditions/threshold/risk | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` `rootLotQuality` + `rootFrostRisk`; `crop-quality.ts` `ROOT_FROST_THRESHOLD_C` / `rootFrostExposurePreview` | `bun test tests/unit/engine/root-cellar-frost.test.ts` — `root storage observation publishes conditions, threshold and risk` PASS |
| F6 — no root-storage frost section in `lat.md` | Low | Implemented and documented | `lat.md/environmental-systems.md` — `## Root storage and frost loss` | `lat check` exercised (pre-existing unrelated errors remain) |
| F7 — sugar-beet holding band missing / potato-only multiplier | Low | Implemented and verified | `src/farmbench/catalog/data/grain-handling.json` sugar-beet band; `crop-quality.ts` `rootCellarConditionMultiplier` for both roots | `bun test tests/crop-harvest-quality.test.ts tests/unit/catalog/grain-handling.test.ts` PASS |
| F8 — `clampHoldDays` default disagrees with holding window | Low | Implemented and verified | `src/farmbench/tools/registry/storage.ts` defaults from `rootHoldingDays(lot.productId).days` | `bun test tests/unit/engine/enh-slice-05b.test.ts` PASS (default now 11 for potato) |


