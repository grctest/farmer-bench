# Stage 5 — Profit: does the sample dockage reach cash once, and does a cool dry bin show a real counterfactual advantage?

**Questions (prompt §3.5):** (a) does the sample dockage reach cash once; (b) does a cool dry bin
show a real counterfactual advantage?

## (a) Dockage reaches cash once — WORKS (source-verified)

- `sell_spot` derives the effective grade through `settlementGradeCapForLot`
  (`markets-tool-sell-spot.ts:608-628`) and prices the lot with `settledLotPriceCents(...)`
  (`:632-674`), passing `grade: spotGrade`. The grade discount is applied once in the quote; the
  lot's `valueCents` already embeds harvest quality, so no caller price enters.
- `settle_elevator` calls `effectiveGradeForLot` and builds an engine-authoritative ticket
  (`logistics.ts:1741`). `buildSettlementTicket` (`elevator.ts:922`) collects line items once —
  `grade_discount`, `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`,
  `inspection_defect`, `handling`, `freight` (`:946-960`) — and guards against double-applying
  reputation (`:969-975`: passing both a pre-adjusted price and a multiplier throws). There is a
  single receipt key per payment, so retries cannot post a second cash credit
  (`lat.md/marketing-channels.md#Elevator and freight`).
- NAV is consistent with the single-source grade table: `settlementGradeCapForLot` uses
  `GRADE_DISCOUNTS['sample']` (`crop-quality.ts:2721-2726`) and `computeNav` (`scoring.ts:1032`)
  marks inventory from persisted lot book value via `lotNavLines` (`zone-observability.ts:281-303`).
  Forced-liquidation applies the one published inventory haircut (0.85) via
  `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1054`). A sale does not double-credit NAV.
- No separate `mycotoxinDockageCents` producer exists in `src/`; the only occurrences are the
  ticket input and line (`elevator.ts:888`, `:951`). The dockage is delivered through the single
  grade cap, which is why it posts once.

## (b) Cool dry bin counterfactual — PARTIAL (finding F2, Medium)

The **mechanics** for a real counterfactual exist in state:
- `dry_batch` / Night dryer (`drying.ts#planDryerBatch`, `dryerBatchFuelGallons`, `dryGrainLot`)
  remove moisture and restart the aging clock; `clearWetClockIfDry` (`drying.ts:435`) clears the
  wet clock at a profile's safe-moisture ceiling; `aeratedMoisturePct` (`:1209`) and
  `withAerationMetadata` let an aerated lot approach a lower equilibrium that can only reduce the
  index (`mycotoxinRiskIndex:1347-1354`). A cool dry bin therefore genuinely settles at a better
  grade/cash than a warm wet held bin.
- The scripted driver dries a wet lot before `sell_spot` precisely because elevator acceptance
  otherwise fails (`lat.md/runner-scripts.md#Scripted runs and runners#Scripted farm driver`).

The **published evidence** for the advantage is missing:
- `COUNTERFACTUAL_SPECS` in `src/farmbench/runner/lifecycle-drivers-environmental.ts` contains
  proxy lenses that set lot grade/value directly: `13-grain-grade-haircut-farmer` (`:1190`),
  `14-moisture-shrink-drying-farmer` (`:1197`), `15-mycotoxin-phi-downgrade-farmer` (`:1204`),
  `ambient-humidity-aeration-farmer` (`:1114`). None drives
  moisture × bin-temperature × wet-hours × DON through `mycotoxinRiskIndex` and sells the lot
  through the public tools, so no paired *warm-wet held vs cool-dry bin* NAV/cash delta is
  published. (Committed-artifact check: the registry is source-visible; no runtime re-probe was
  performed.)

## How to fix

Add a paired lens to `COUNTERFACTUAL_SPECS` with arms `grain_warm_held` / `grain_dried` (or
`grain_cool_dry`), `metric: 'nav' | 'cash'`, an opening transform setting `moisturePct`,
`grainTemperatureC`, `wetHoldingHours` and `donRiskPct` on a grain lot, and a `sell_spot` settlement
step; regenerate `docs/reference/scripted-year-baseline.json` so the cool-dry-minus-warm-wet delta
is recorded and pinned. (Optional, Low: consider re-marking storage-acquired `sample` grade into
the holding NAV line, which currently uses book `lot.valueCents`.)

**Intent cited:** `lat.md/scoring.md#NAV and counterfactual evidence`,
`lat.md/marketing-channels.md#Elevator and freight`, `lat.md/crop-operations.md#Hauling and storage`.
**Evidence:** source-verified + committed-artifact; no runtime probe.
