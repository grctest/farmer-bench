# Cross-report conflicts and collisions

These are places where two reports disagree, where one report is internally inconsistent, or
where two proposed fixes would collide if applied independently. They matter because a naive
"apply every recommendation" pass would introduce regressions.

## 1. Heat thresholds (4 reports interact)

- `heat-dome-extreme/H-01` (Critical): set `HEAT_DOME_REQUIRED_HOT_DAYS` from 1 to the calibrated
  multi-day count (5).
- `drought-heat-at-bloom/F34-03` (Medium): flowering heat-kill ignores per-crop minimum hot days.
- `flowering-heat-shatter/F-02` (High): calibrated heat thresholds are not what runs; reachability
  unproven.
- `heat-dome-extreme/H-05` (High): flowering heat-kill fires on one hot day, independent of the dome.

**Collision:** `agronomy.ts:1816,1906` consume the same global constant for crop heat-kill as the
dome arming uses. Blindly raising the constant to 5 would change crop damage as well as event
frequency, possibly making flowering damage *less* responsive while "fixing" the dome.

**Resolution rule:** split the concepts. Keep a per-event "dome arming" threshold and a separate
per-crop heat-kill threshold (from crop catalog data), then test each independently.

## 2. Decommission liability and energy NAV

Reports touching decommission: `solar-array` (Low/Medium), `wind-turbine` (Low), `biogas-digester`
(Medium), `sales/53-solar-wind-electricity` (High: booked but never settles), `seams/03` (High:
advertised NAV delta omits the booked liability), `diversified-ancillary-income` (Medium:
unattributed payable on retirement).

**Collision:** some fixes add the liability to NAV, others add disposal proceeds or a resale
share; applied separately they can double-count or offset the same cents. Others disagree on when
it settles (end of life vs disposal only).

**Resolution rule:** one energy-lifecycle owner defines: (a) where the liability is booked,
(b) where it is discharged, (c) how NAV reads it once. All entity reports defer to it.

## 3. `ignoredArgs`: resolved vs open

One report marks silent argument ignoring resolved; 11 High findings across other entities say
caller arguments are silently ignored. This is not a true contradiction (different tools), but it
shows there is no single policy.

**Resolution rule:** choose one schema policy - either every declared arg is honoured, or the
result echoes an explicit `ignoredArgs` list - and enforce it centrally in `validateToolArgs`.

## 4. Energy settlement idempotency (`ALREADY_SETTLED`)

Resolved in `contract-derivatives-marketer`, still open for `solar-radiation-generation`,
`sales/53-solar-wind-electricity` and `sales/55-biogas-revenue`. Settlement idempotency appears to
differ by energy site type and by outlet.

**Resolution rule:** use the ledger once-key for every energy settlement, not per-site ad-hoc flags.

## 5. Price authority at sale outlets (`settledLotPriceCents`)

Many reports each propose a different authority: lot value, catalog base price, processor
multiplier, or an outlet-specific derived price. Applying each fix locally would *increase* the
number of authorities.

**Resolution rule:** define one canonical lot-settlement price reader and require every outlet to
call it. Outlet-specific transformations (processor multiplier, grade haircut) become explicit,
tested stages of that reader, not separate computations.

## 6. `applySoilAmendment` behaves differently per caller

Resolved in `compost`, open in `biochar`, `biologicals`, `compost-windrow`. A fix in one caller can
regress another because the helper is shared.

**Resolution rule:** fix the shared helper once with a contract test covering all four callers.

## 7. Temporal quantization (`qDayByZone` / `qDay`)

Resolved in the cell-kernel close report, open in burn-threshold and partial-coverage reports.

**Resolution rule:** the cell-kernel is the owner; the other two should consume its quantization
rather than re-derive it.

## 8. Zoned harvest: flower fixes do not generalize to grain

Flower reports mark `crop-zones.ts` harvest resolved; canola/soybean/sunflower/winter-wheat report
the same path as Critical because the grain settlement surface is bypassed.

**Resolution rule:** the flower path is a special case. Fix the shared helper so the common path
does grain settlement, with flower quality overlay as an injected branch - not four per-crop edits.

## 9. Lien enforcement: memo vs hard block

`collateral-lien-sale-guard/F14-3` notes `LIEN_LOCK_MODE = memo_only` (tool-layer only). Other
finance reports assume a lien actually blocks or subordinates a sale.

**Resolution rule:** make it a product decision, documented in the authority registry; do not let
different reports assume different behaviour.

## 10. Internal inconsistency within single reports

`get_compound_disaster_status` (compound-disaster-campaign) and several symbols in
`closed-period-ledger-integrity` appear under both resolved and open sections of the same report.

**Resolution rule:** each report should carry an explicit `resolved` table and an `open` table with
non-overlapping symbols; the synthesis index can then trust them.
