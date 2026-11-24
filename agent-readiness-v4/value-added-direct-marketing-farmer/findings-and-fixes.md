# Findings and fixes — value-added / direct-marketing farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, and `FIXED`-with-residual finding was re-opened against current source. A light seed-1 probe confirmed relevant tool registration; full-season probes were not re-run. **All other findings are source-verified, runtime not re-probed**; no probe result is fabricated. v3 IDs are retained; **status is v4 status**.

Severity: **Critical** = crashes dispatcher/blocks strategy; **High** = destroys value or misleads dominant path; **Medium** = partial wiring/unpriced constraint; **Low** = naming/schema/doc drift. Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.

---

## F-02 — High — still-open — No public producer of raw meat / produce / milk kg lots

**Evidence.** `RAW_MEAT_COLLECT_PRODUCTS` (`src/farmbench/tools/livestock/registry-livestock.ts:215`) and `resolveProductUnitDraw(herd, productId, isRawMeatCollect)` (`:234,239,645`) still require an explicit per-product bucket (`productUnitsByProductId`, `:237`) that no public tool writes for meat; only wool is written by the care shear path. `process_livestock` mints cull/meat lots, but a `collect {product:'lamb',unit:'kg'}` against a newly bought flock still has no bucket to draw. No `produce` lot producer exists in `src/`. Source-verified, runtime not re-probed.

**Exact fix.** Derive a daily raw-meat output from herd state (as wool does) or add a `dress` action that fills the bucket; add a public `buy_raw_lot`/`deliver_as_lot` for `produce` kg; add `lactating`/`lactationDay` to `buy_livestock` or a `freshen` action.

## F-06 — Medium — still-open — `place_limit_order` is a no-op advertised as `OK`

**Evidence.** `src/farmbench/tools/registry/markets.ts#place_limit_order:232` appends a resting record and returns `OK {status:'resting', fillSimulated:false, cashEffectCents:0}` (`:267`). `NOT_SIMULATED` is registered (`src/farmbench/tools/tool-codes.ts:216`) but unused by this tool. Source-verified, runtime not re-probed.

**Exact fix.** Return `NOT_SIMULATED` from the handler, or implement a real fill seam in `src/farmbench/engine/market-system.ts` that rests against the daily price and calls `sellSpotLot` when crossed.

## F-05 — High — PARTIAL — Specialty gates state-derived, caller `passedSpec` residual

**Evidence.** FIXED part: `sample_lot` (`src/farmbench/tools/registry/markets-specialty.ts:454`) persists state-derived identity; settlement uses `specialtyIdentityGates` (`:496,745`) and `passedSpec = usesPersistedGates && gates?.allMet === true` (`:771`). Residual: without a signed programme/persisted identity, caller-supplied booleans still cross the boundary (`:861-876`). Source-verified, runtime not re-probed.

**Exact fix.** Require a signed programme or persisted identity for any specialty product; derive gates from state unconditionally.

## F-10 — Medium — PARTIAL — Value-added chain registered; traceability still shallow

**Evidence.** FIXED part: `VALUE_ADDED_CHAIN` (cleanout/label/traceability/withdrawal/sell duties) is in `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:360-422`); processed goods are covered by residue selection (`src/farmbench/engine/food-safety.ts:44` `productId.startsWith('processed_')`); withdrawal is checked at `value-added-processing.ts:371`. Residual: `traceabilityComplete` (`food-safety.ts:182`) still checks only non-empty id/productId. Source-verified, runtime not re-probed.

**Exact fix.** Propagate `sourceLotId`/herd withdrawal into `ProcessingBatchState` and gate finished-good sale; deepen `traceabilityComplete` to require lineage.

## N-1 — High — PARTIAL — Canning/freezing raw inputs not probe-verified

**Evidence.** Curing is reachable through alias matching and lb→kg conversion (`src/farmbench/engine/value-added-processing.ts:174,361`). Canning/freezing can in principle be fed by harvested alias crops (`harvestToInventory` sets `productId:cropId`), but this was not re-probed in v4 and is gated by the F-02 raw-supply gaps. Source-verified, runtime not re-probed.

**Exact fix.** Add tool-only tests that drive all five processing lines with tool-produced lots.

## F-12 — Low — still-open — `send_to_processing` name misleads

**Evidence.** `src/farmbench/tools/registry/markets.ts:893` still registers `name:'send_to_processing'` for livestock carcass delivery; finished goods are sold via `sell_product`/`sell_direct`. Source-verified, runtime not re-probed.

**Exact fix.** Rename to `send_livestock_to_processing` with a `TOOL_ARG_ALIASES` migration entry in `src/farmbench/tools/registry-types.ts`.

## F-14 — Low — still-open — `lat.md` documentation drift

**Evidence.** `lat.md/crop-operations.md:51` still states "processHarvestLot still leaves a zero-quantity graded lot that no sale tool accepts", contradicting `src/farmbench/engine/postharvest.ts#processHarvestLot` which mints a positive-quantity `*-GRADED` lot. Source-verified (doc read).

**Exact fix.** Parent-agent edit to `lat.md/crop-operations.md:51`; out of write scope here.

---

## F-13 — Critical — FIXED — Fractional finished-good quantities no longer crash phase close

**Current evidence.** `src/farmbench/engine/value-added-processing.ts:411` now computes `outputKg = Math.max(1, Math.round(consumedKg * profile.yieldRatio))`, and `src/farmbench/engine/postharvest.ts:216` uses `keptKg = Math.round(consumedKg * (1 - profile.trimLossPct))`, satisfying the safe-integer quantity invariant at `src/farmbench/engine/state/invariants.ts:975`. Source-verified, runtime not re-probed.

## F-08 — Medium — FIXED — Postharvest line no longer written down 50% in NAV

**Current evidence.** `src/farmbench/engine/postharvest.ts:165` sets `resaleValueCents: profile.capitalCents` (was `Math.round(capitalCents * 0.5)`). Source-verified, runtime not re-probed.

## N-3 — High — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json` records seed 1 at −478,835¢ (`profitable:false`) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable; `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 sets only the published-flag threshold, and `:40-49` fails closed when a published flag disagrees with recomputed profit. **Caveat:** seed 1 remains unprofitable, no value-added-specific payback band exists, and a value-added payback figure was not re-probed.

## Other preserved FIXED paths

F-01 (`sellFinishedGoodLot` at `markets.ts#sell_product` + `market-channels.ts#sell_direct`); F-03 (`advanceProcessingNight` in owner-only Night, `src/farmbench/engine/labor-system.ts:545`); F-04 (`outputValueCents` from line price, `value-added-processing.ts:397-404`); F-07 (`Observation.valueAdded`, `profit-opportunities.ts` levers); F-09 (fallback schema keys); F-11 (per-day capacity `processedDayKey`); N-2 (`processHarvestLot` mints `*-GRADED` with positive quantity, `postharvest.ts:228-247`).

---

## v3 findings now closed by applied fixes

- **F-13** — integer quantization of finished/postharvest lots (post-v3 fraction-kg fix).
- **F-04 (strengthened)** — finished-good book value is now source value plus posted cost, with `NO_PROVENANCE` gating an unvalued source (`value-added-processing.ts:417-424`); no new closure.
- **New caveat** — finished-good sales require lien release (`SALE_REQUIRES_LIEN_RELEASE`, `src/farmbench/tools/registry/markets.ts:103-105,478-486`); recorded in stage 6.
- **F-08** — full-capital resale for postharvest lines.
- **F-10** — `VALUE_ADDED_CHAIN` registered and processed goods residue-tested (residual: traceability depth).
- **N-3** — PARTIAL: published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no value-added payback band.

## Recommended fix order

1. F-02 (raw supply) — unlocks all five lines.
2. F-06 (no-op limit order) — stops advertising a false `OK`.
3. F-05/F-10 residuals — gate specialty/traceability on state.
4. F-12/F-14 — naming and doc drift; preserve all FIXED paths and regression tests.
