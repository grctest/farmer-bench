# Findings and fixes

Re-derived from current source on 2026-12-29. Evidence class is
`source-verified` unless noted. No runtime probe was performed.

Severity scale: **Critical** (core-loop blocker, state corruption, harness
crash, money mint), **High** (advertised capability dead, materially
misleading, economically exploitable, major compliance gap), **Medium**
(partial mechanic, hidden state, material friction), **Low** (localized
drift).

---

## F-LP-01 — Critical — Zoned lime completion never settles

**Where:** `src/farmbench/engine/scheduler/index.ts` (the `deGated && deZoned`
skip before `applyCropWorkOrderCompletion`), `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`
(`lime_soil` arm), `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`.

**What happens.** `apply_lime` creates an operation `'fertilize'` work order
with `effectData.kind = 'lime_soil'`. `isZoneDEOp('fertilize')` is true and
every opening field has zones, so the scheduler fans out / commits the work
through `applyZoneDECommit`, which calls `applyLimeToZones` and `writeZonePlots`
but never calls `applyLimeWorkOrder`. `applyLimeWorkOrder` is the only writer
that (a) consumes `lime` inventory, (b) posts the `fertilizer`/`inventory`
ledger expense, and (c) stamps `field.lime`. Net effect on the default path:
pH rises on the zone but lime tons are not debited, no expense is posted, and
`limeStatus` stays `'none'`.

**Fix.** In `applyZoneDECommit`'s `lime_soil` arm, after `applyLimeToZones`,
mirror the whole-field completion: proportionally consume `lime` inventory
(`order.acres`-scaled `tonsPerAcre` for the zone), post the
`fertilizer`/`inventory` ledger entry with a once-key per (order, zone), and on
the final zone stamp `field.lime` (`status`, `appliedYearIndex`, `appliedDay`,
`spreaderId`). Alternatively, exclude `lime_soil` from the zone-DE skip so
`applyLimeWorkOrder` always runs once, and remove the duplicate `lime_soil`
branch from `applyZoneDECommit`.

**Positive regression.** Fresh zoned field with 2 t of lime in inventory and a
kitted spreader; apply 2 t/ac across the field and advance to completion.
Assert: inventory falls by `2 × 40 = 80 t` (or the test's acreage), ledger has
one balanced `fertilizer` debit, `field.lime.status` is
`applied_pending_incorporation`/`incorporated`, and a second order with no
remaining stock is refused `INSUFFICIENT_INVENTORY`. Also assert the zone soil
pH changed.

**Negative regression.** Replay the same completion tick twice and assert the
inventory and ledger post exactly once (idempotency), and that an order that is
cancelled/failed leaves inventory untouched.

---

## F-LP-02 — Medium — Recommended tonnage does not reach `targetPh`

**Where:** `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationTonsPerAcre`,
`src/farmbench/engine/soil.ts#applyLime`.

**What happens.** Recommendation = `gap × (1 + bufferPh/8) × 2`, while the
engine response is `shift = min(1, t / 2)`, `ph += (6.8 − ph) × shift`. For
small gaps the recommended rate only partially closes the gap (6.5 → target
6.8 gives 1.11 t/ac → pH 6.67). Larger gaps saturate at shift 1.

**Fix.** Derive tonnage from the inverse of `applyLime` (e.g. `t = 2 ×
(buffer-scaled target gap)`) or expose `expectedPh` in `recommend_lime` and
document that the rate targets the band, not exact `targetPh`. Keep one
authority shared with `observe-alerts.ts#fieldDecisionProjection.limeAdvice`.

**Positive regression.** For pH 5.5 and target 6.8, assert
`applyLime(soil, limeRecommendationTonsPerAcre(...)).ph` is within 0.05 of the
target (or the published tolerance) and `phQualityFactor` reaches 1.0.

**Negative regression.** Assert the recommendation is stable/deterministic and
returns 0 when `ph >= targetPh`.

---

## F-LP-03 — Medium — Lime workflow has no completed-soil-test precondition

**Where:** `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime`,
`src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`.

**What happens.** `recommend_lime` falls back to `field.soil.ph` when no
completed test exists (basis discloses it), and `apply_lime` accepts a caller
rate without requiring a completed test or a fresh test relative to the lime
clock. The intended test → recommend → apply loop is therefore optional; an
agent can skip `soil_test` entirely and still lime.

**Fix.** Either (a) publish a documented advisory gate: have `recommend_lime`
return `basis: 'field soil pH'` plus a `precisionAdvised: false` flag and
`enablingTool: 'soil_test'`, and have `createLimeWorkOrder` append a warning
when no completed test exists (without blocking, to preserve the calibration
path); or (b) if the strategy requires it, require a completed test in
`createLimeWorkOrder` (return `SOIL_TEST_REQUIRED`, `enablingTool: 'soil_test'`).
Choose one and update the tool description.

**Positive regression.** With a completed test, `recommend_lime` reports
`basis: 'completed soil-test composites'` and per-zone rates from composites;
`apply_lime` does not refuse.

**Negative regression.** With no test and option (b) chosen, `apply_lime`
returns `SOIL_TEST_REQUIRED` without mutating state; with option (a) chosen,
`recommend_lime` still returns field-pH basis and `enablingTool: soil_test`.

---

## F-LP-04 — Medium — Per-zone pH is hidden and field pH is not refreshed

**Where:** `src/farmbench/tools/registry/observability.ts` (`get_field_status`,
`get_zone_detail`, `get_nutrient_status`), `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots`.

**What happens.** `writeZonePlots` writes `field.zoneSoils[zone.id]`, and
agronomy reads that zone soil, but no observation surfaces `zoneSoils` pH.
`get_field_status` rounds pH to 1 dp (5.96 → 6.0) and `get_nutrient_status`
reads the unchanged field scalar `field.soil.ph`. After a zoned lime pass the
agent sees no pH change and `limeStatus: 'none'`.

**Fix.** Expose `zoneSoils[zone.id].ph` (and `organicMatterPct`) in
`get_zone_detail` and `get_field_status.zones[]`; return field pH at 2–3 dp;
after a zoned commit recompute/report the acreage-weighted field pH (or label
`field.soil.ph` as the scalar baseline). Include `limeStatus` per zone.

**Positive regression.** Apply lime to one zone, then call `get_zone_detail`
and `get_field_status`; assert the zone pH increases and the reported field pH
(if weighted) moves by `zoneShare × delta`.

**Negative regression.** Assert `get_field_status` never shows an unrounded
in-band value for a pH below 6.0 (e.g. 5.96 must not display as 6.0).

---

## F-LP-05 — Medium — `get_field_budget` ledger variance omits field costs

**Where:** `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance`,
`src/farmbench/engine/scheduler/index.ts` (`postWorkOrderCosts`),
`src/farmbench/tools/registry/field-work.ts` (soil-test posting).

**What happens.** The variance sums only ledger postings whose `fieldId`
equals the plan's field. Only `crop-completion-harvest.ts` calls
`withPostingFieldId`; fuel/wear and soil-test postings have no `fieldId`, and
the zoned lime expense never posts. The reported `realizedCostCents` therefore
looks like near-zero field spend.

**Fix.** Stamp `fieldId` on every field-scoped posting at the writer
(`postWorkOrderCosts`, `soil_test`, `applyLimeWorkOrder`, `applyFertilizerWorkOrder`,
etc.) or extend `cropPlanLedgerVariance` with a documented
`untaggedCostsCents` / `scope` field so the agent can see the gap.

**Positive regression.** Perform a soil test and a lime apply, then call
`get_field_budget`; assert `realizedCostCents` includes both (or an explicit
untagged bucket reports them).

**Negative regression.** Assert a posting for a different field is never
included, and replaying the same settlement does not double-count.

---

## F-LP-06 — Low — `recommend_lime` accepts unbounded pH targets

**Where:** `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime`.

**What happens.** `targetPh` and `bufferPh` are validated only as finite
positive numbers. `targetPh: 14` returns a huge t/ac figure; `bufferPh` is
clamped internally to 0–1 after division by 8.

**Fix.** Validate `targetPh` within a published band (e.g. 4.5–8.5) and
`bufferPh` within 0–8, returning `VALIDATION_ERROR` with the accepted band.

**Positive regression.** `targetPh: 6.8, bufferPh: 6.8` returns a positive
rate; boundary values pass.

**Negative regression.** `targetPh: 14` and `bufferPh: -1` return
`VALIDATION_ERROR` and no recommendation.

---

## F-LP-07 — Low — Three-season staleness and `PAYBACK_BEYOND_HORIZON` unreachable

**Where:** `src/farmbench/engine/soil-grading.ts#limeStaleStatus`; all five
callers (`registry-work-order-lime.ts`, `crop-completion-harvest.ts`,
`observe.ts`, `observe-views.ts`, `observe-alerts.ts`).

**What happens.** `LIME_STALE_SEASONS = 3`, `LIME_STALE_DAYS = 1,095`, but the
default window is `LIME_STALE_DAYS_WITHIN_HORIZON = 274`. The
`staleAfterDays === LIME_STALE_DAYS` branch (and the `PAYBACK_BEYOND_HORIZON`
disclosure) is only reachable if a caller passes `LIME_STALE_DAYS`; no
production caller does.

**Fix.** Document 274 days as the single published horizon window and delete
the dead three-season branch, **or** thread a published
`staleAfterDays`/`stalenessRule` argument from the field-status/observation
callers so the disclosure is reachable when the horizon allows it.

**Positive regression.** With a lime stamped 300 days ago and no re-test,
`limeStaleStatus({...})` (no override) returns `stale: true` with reason
`lime_stale_within_horizon_without_retest`.

**Negative regression.** With a re-test after the application, the same input
returns `stale: false, reason: 'retest_verified'`; with a one-day-old
application it returns `lime_within_validity_window`.

---

## F-LP-08 — Low — Committed LIME-3 test contradicts current VRA-lime route

**Where:** `tests/unit/w4-workorders.test.ts` (`LIME-3 variable-rate lime is
refused with an apply_lime redirect`).

**What happens.** The test asserts `UNSUPPORTED_PRODUCT` + redirect for
`productId: 'lime'`, while current `variableRateApply` routes exact `lime` to
`createLimeVraWorkOrders` (and only `lime:*` returns `UNSUPPORTED_PRODUCT`).

**Fix.** Rewrite LIME-3 to assert the per-zone work-order path for exact
`lime` (or use `lime:pelletized` to keep testing the redirect) and add a
separate negative case for the prefixed id.

**Positive regression.** Exact `lime` on a kitted field produces one
`OK`/`QUEUED` order per zone and a summary.

**Negative regression.** Without a spreader, exact `lime` returns
`LIME_SPREADER_REQUIRED`; `lime:foo` returns `UNSUPPORTED_PRODUCT`.

---

## F-LP-09 — Low — `limeAdvice` in-band rate and missing stale alert

**Where:** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`.

**What happens.** `limeAdvice` returns `status: 'in-band'` together with a
positive `tonsPerAcre` (e.g. 6.5 → 1.11 t/ac). Separately, `limeStale` is only
a boolean in the projection; there is no alert with `noticeEnablingTool` for
stale lime.

**Fix.** Return `tonsPerAcre: 0` (or `advisoryOnly: true, recommendation:
'none'`) when `status === 'in-band'`; add a stale-lime alert with
`enablingTool: 'get_soil_report'` / `'apply_lime'`.

**Positive regression.** pH 5.6 returns status `acidic` and a positive rate;
pH 6.5 returns `in-band` with zero recommended rate.

**Negative regression.** Stale lime with no re-test raises the alert once and
names the enabling tools.

---

## F-LP-10 — Low — `expectedPhDelta` ignores zone share on zone-scoped apply

**Where:** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`.

**What happens.** `expectedPhDelta` is computed from `rateValue` (or 30% of it)
on the field soil, without scaling by `order.acres / field.acres`; the engine
scales the application by the treated share. The pre-consumption preview
overstates a partial-zone step.

**Fix.** Compute `effectiveRate = rateValue × (acres / field.acres)` before
the `applyLime` preview, or publish both the zone rate and the field-average
step.

**Positive regression.** A one-zone order shows `expectedPhDelta` equal to the
step the zone commit produces (`rate × zoneShare`).

**Negative regression.** A whole-field order's `expectedPhDelta` is unchanged.

---

## Corrections to prior notes (source re-derivation)

- **Prior LP-04 "lime inventory is never reserved".** Corrected: 
  `createLimeWorkOrder` calls `reservedInventoryQuantity` and includes every
  non-terminal work order (`order.acres × effect.tonsPerAcre`), so two
  overlapping *pending* orders are refused while both are live. The real
  defect is that completion never debits (`F-LP-01`), so once the first order
  reaches `complete` the stock is still available.
- **Prior LP-02 "VRA lime is redirected to `apply_lime`".** Corrected: exact
  `productId: 'lime'` now routes through `createLimeVraWorkOrders` and
  creates one priced, spreader-gated order per zone; only `lime:*` returns
  `UNSUPPORTED_PRODUCT` with the redirect.
- **Prior LP-01 "three-season staleness may exceed the 365-day horizon".**
  Current code collapses the default window to 274 days; only an explicit
  `staleAfterDays: LIME_STALE_DAYS` request is beyond horizon, and that request
  has no live caller (`F-LP-07`).

## Economic note (not a code defect)

On the default opening state (pH 6.5, optimal band 6–7, class B ceiling), liming
has no sufficiency or class-ceiling headroom and is a pure cost. The
lime-and-pH persona is **not economically demonstrated** for seed 1; that is a
scenario-design observation, not a defect, and must not be reported as a
profit result.

---

## Implementation status

Implemented and verified against current source on 2026-12-31. No finding is
blocked, partially implemented or left as follow-up. Regression suite:
`tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` (14 tests).

| ID | Severity | Status | Files and symbols changed | Evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-LP-01 | Critical | **Implemented and verified** | `src/farmbench/engine/crop-zone-commit.ts#settleZonedLime` (new, called from `applyZoneDECommit` `lime_soil` arm); uses `withPostingFieldId` | New test `F-LP-01 ... whole-field order consumes per-zone tons, posts field-tagged ledger and stamps field.lime` and `a second order with no remaining stock is refused INSUFFICIENT_INVENTORY` | Zoned lime completion now consumes lime inventory per zone, posts a balanced `fertilizer`/`inventory` ledger entry once per (order, zone) with a `lime:<order>:<zone>` once-key and `fieldId`, and stamps `field.lime` on the final zone. Replays no longer re-consume or re-post. |
| F-LP-02 | Medium | **Implemented and verified** | `src/farmbench/engine/soil-variable-rate.ts#limePhResponse` (new shared authority), `#limeRecommendationTonsPerAcre` (inverse of response), `#limeRecommendationsByZone` (`expectedPh`); `src/farmbench/engine/soil.ts#applyLime` now delegates to `limePhResponse` | New tests `F-LP-02 ...` (pH 5.5 → 6.8 reaches target and `phQualityFactor` 1.0; zero rate at/above target) | Recommended tonnage now inverts the engine response (`shift = min(1, t/2)` toward `LIME_NEUTRAL_PH`), so the recommended rate reaches at least `targetPh` (capped at the neutral ceiling) instead of stopping partway. Buffer factor still scales for buffer capacity. |
| F-LP-03 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/w3-read-tools.ts#recommend_lime` (`precisionAdvised`, `enablingTool: soil_test` / `applyEnablingTool`, updated description); `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (advisory warning when no completed test) | New tests `F-LP-03/F-LP-06 ... no completed test reports field basis, precisionAdvised false and soil_test`, `apply_lime warns when no completed soil test exists`; `tests/unit/w3-read-tools.test.ts` updated | Chose the documented advisory gate (option a): booking is not blocked (calibration path preserved) but `recommend_lime` discloses the field-scalar basis and points at `soil_test`, and `apply_lime` warns when no completed test exists. |
| F-LP-04 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/observability.ts` (`get_field_status`, `get_zone_detail`, `zoneSoilsRollup`): pH at 2 dp, zone `organicMatterPct`, zone `limeStatus` | New test `F-LP-04 orientation reads expose 2dp pH and zone pH` (5.96 stays 5.96 in field and zone soil; zone `organicMatterPct`/`limeStatus` present) | pH reads round to 2 dp instead of 1 dp so sub-6.0 values are not shown as 6.0; zoned commits already mirrored area-weighted field pH and that stays. |
| F-LP-05 | Medium | **Implemented and verified** | `withPostingFieldId` tagged in `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`, `src/farmbench/tools/registry/field-work.ts` (soil test), `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder`/`#applyFertilizerWorkOrder`, `src/farmbench/engine/crop-zone-commit.ts` (lime/labour/stone/rock), `src/farmbench/engine/crop-completion.ts` (flower cut labour); `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` adds `untaggedCostsCents` and `scope` | New tests `F-LP-05 ... fuel/wear posting carries the order fieldId`, `plan ledger variance includes field-tagged postings and discloses untagged spend` | `get_field_budget` ledger variance now includes field-tagged soil-test, lime, fertilizer, fuel/wear and local labour postings and reports remaining untagged ledger debits explicitly. |
| F-LP-06 | Low | **Implemented and verified** | `src/farmbench/engine/soil-variable-rate.ts#LIME_TARGET_PH_BAND` (4.5–8.5), `#LIME_BUFFER_PH_BAND` (0–8); `w3-read-tools.ts#recommend_lime` schema + handler validation | New tests `F-LP-06 ... unbounded targetPh and bufferPh are refused`; `tests/unit/w3-read-tools.test.ts` | `recommend_lime` now refuses `targetPh` outside 4.5–8.5 and `bufferPh` outside 0–8 with `VALIDATION_ERROR` and the accepted band. |
| F-LP-07 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observe.ts#get_soil_report` (`stalenessRule`/`staleness_rule` schema + handler, passes `staleAfterDays: LIME_STALE_DAYS`); `lime` response includes `stalenessRule` | New test `F-LP-07 ... three_season request discloses PAYBACK_BEYOND_HORIZON inside 365 days` (and invalid rule → `VALIDATION_ERROR`) | The published three-season rule is now reachable from the public surface (`get_soil_report`), returning `paybackBeyondHorizon` + disclosure inside the 365-day horizon. Default window remains 274 days. |
| F-LP-08 | Low | **Implemented and verified** | `tests/unit/w4-workorders.test.ts` (`LIME-3` rewritten) | `timeout 180 bun test tests/unit/w4-workorders.test.ts -t "LIME-3"` → 1 pass | Changed test expectation to the current contract: exact `lime` creates a zoned order (spreader-gated; refusal names `buy_machine` without a spreader), `lime:*` returns `UNSUPPORTED_PRODUCT` with the `apply_lime` redirect. |
| F-LP-09 | Low | **Implemented and verified** | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (in-band/at-ceiling `tonsPerAcre: 0`, `recommendation`), `#limeStalenessAlerts` (new alert); `src/farmbench/engine/observe-views.ts` wires the alert; `src/farmbench/engine/observe.ts` `limeAdvice` type; `tests/unit/engine/lime-advice-observation.test.ts` updated | New tests `F-LP-09 ... stale lime raises an alert naming the enabling tools`, `in-band field advice has zero rate and no expected step` | In-band fields now report a zero recommended rate and `recommendation: 'none'`; stale lime raises an alert (`lime_stale:<fieldId>`) with `enablingTool: get_soil_report` and `nextTools: [get_soil_report, apply_lime]`. |
| F-LP-10 | Low | **Implemented and verified** | `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (`expectedPhDelta` scaled by `acres / field.acres`) | New test `F-LP-10 ... a one-zone order previews the zone share step` | A zone-scoped booking now previews the treated-share pH step instead of the whole-field step; whole-field orders are unchanged. |

### Notes on verification scope

- All new assertions live in
  `tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` (14 tests, 50 expects).
- Adjacent suites re-run: `tests/unit/engine/lime-advice-observation.test.ts`,
  `tests/unit/w3-read-tools.test.ts`, `tests/vra-schema.test.ts`,
  `tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts`,
  `tests/unit/engine/zone-commit-grid-delta.test.ts`,
  `tests/unit/final-cross-observation.test.ts`.
- Unrelated pre-existing failures observed in this workspace and left
  untouched: 4 tests in `tests/unit/w4-workorders.test.ts` (plant quality
  stamp, harvest activation, work-window gate, traffic override) and 1 in
  `tests/harvest-context.test.ts` (weed-charge ledger balance).
- `bunx biome check` on every touched file exits 0 (warnings only).
