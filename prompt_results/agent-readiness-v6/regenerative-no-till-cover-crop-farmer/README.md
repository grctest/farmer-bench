# Agent-readiness audit: the regenerative no-till / cover-crop crop farmer

Source-verified audit of the **current** FarmBench codebase against the narrow persona: a
soil-health-driven crop farmer running no-till/strip-till, companion cover crops and biological
amendments through a full 365-day season on the public tool surface. No tests, no dispatcher
probe and no live model provider were run.

## Overall verdict: Partially functional

**Technical support: partial.** Every named tool in the persona path is registered exactly once,
provider-visible, reachable at the opening, and routed to a live handler. The scheduler, work-order
activation, settlement, ledger and scoring machinery behind plant → tend → terminate → harvest →
sell is wired end to end. But the only opening field (F-001) is a **zoned** field, and the zoned
crop-advancement path supplies no water, nutrient, pest, physical, management, amendment,
intercrop-competition or pollination quality channel. The regenerative add-ons therefore have
little or no agronomic effect on the field the agent actually farms: paid amendments never reach
the zoned stand, and the companion-cover nitrogen credit is a flat per-profile booking that a graze
does not reduce.

**Economic viability: not established.** No run was executed (operator constraint), so no claim of
seed-1 or persona profitability is made. Source arithmetic shows the published fall-to-spring
cover-mix termination window is display-only and, as a *published* practice, falls outside a
365-day horizon that starts on day 1, while the in-horizon cover credits are flat/biomass-derived
and one of them (the per-acre soil-service credit) is never paid on a zoned field. Generic
reference profitability is explicitly not treated as persona profitability.

## Audit header

| Item | Value |
| --- | --- |
| Seed | `1` (fixed for the persona; **no seeded run executed** — runtime not re-probed) |
| Ruleset | `realism_v1` — `SPATIAL_DEFAULTS`: 1 m grid, zones enabled (2 opening zones on F-001), grid enabled |
| Opening scenario | `buildStartingState` default catalog opening: F-001, 40 leased acres, 2 zones + 1 m grid, $100,000 cash, $50,000 operating line, 60-head layer herd (out of scope for this persona), 10-machine fleet including planter, combine, grain/corn headers, sprayer and chisel plow |
| Horizon | 365 days / 1,460 ticks (`--days 365`; dispatcher horizon clamp) |
| Evidence classes used | **source-verified** and **historical** (prior report kept as a lead only). Committed artifacts are dated evidence, not proof of today's source. **No runtime-probed evidence produced.** |
| Probe status | Fixed-seed public-dispatcher probe **skipped** per operator instruction; runtime behavior not re-probed. Findings rest on static file/symbol evidence and source-derived arithmetic. |
| Constraints honored | No `bun test`/test harness/CI; no subagents; no live model provider; no source, test, catalog, config or `lat.md/` modification. |

## Index

| Document | Contents |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | `get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, `get_intercrop_status` |
| [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | `set_tillage_system`, `record_crop_plan`, `get_field_budget`; policy persistence and caller budget |
| [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | `order_input`, `plant_field`, `plant_intercrop`, `apply_soil_amendment`; delivery, activation, caps |
| [stage-4-tending.md](stage-4-tending.md) | `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `get_amendment_status`; uptake/water/N |
| [stage-5-termination.md](stage-5-termination.md) | `terminate_intercrop`, `terminate_cover` work order; no-till refusal, N credit, residue, service credit |
| [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | `harvest_field`, drying/storage, `sell_spot`; grade/yield/value, lot identity, cash once |
| [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Cost reconciliation, plan variance, second cycle, year-boundary persistence, technical vs economic result |
| [findings-and-fixes.md](findings-and-fixes.md) | Every finding with severity, source evidence, exact fix and positive/negative regression scenarios |
| [verification.md](verification.md) | Method, docs read, evidence-class ledger, section-4 symbol checklist, limits |

## Findings at a glance

| ID | Severity | Summary | Evidence |
| --- | --- | --- | --- |
| F22-02 | High | Zoned crop advancement supplies no water/nutrient/pest/physical/management/amendment/intercrop/pollination quality channel; only kill gates and GDD apply | source-verified |
| F22-03 | High | Zoned cover termination pays N credit but never the per-acre soil-service credit; published fall-to-spring window is unreachable within horizon | source-verified |
| F22-04 | High | Paid amendments never reach a zoned crop: uptake/water factors are whole-field only and slow N lands on `field.soil`, not `zoneSoils` | source-verified |
| F22-01 | Medium | Crop-plan realized-cost attribution incomplete: only two harvest repair postings stamp `fieldId`; seed/fertilizer/chemical/field-work/storage/sale debits missing | source-verified |
| F22-B | Medium | Grazing the companion cover and then terminating it still banks the full flat profile N credit after biomass was removed | source-verified |
| F22-05 | Medium | Companion termination N is flat per profile with no crop-year guard; repeated plant/terminate cycles re-bank it | source-verified |
| F22-06 | Medium | `recordCropPlan` can mint duplicate IDs after an amendment or a second field; invariant then rejects the legitimate call | source-verified |
| F22-07 | Medium | `order_input` advertises `product_id`/`productId` but the handler reads only `product`/`item` | source-verified |
| F22-09 | Medium | Zoned harvest of a cover-mix stand is bookable, then throws `UNSELLABLE_CROP` inside the zone commit | source-verified |
| F22-10 | Medium | Cover termination window is hard-coded display text; no tool enforces it and the published fall-to-spring cycle is year-ambiguous | source-verified |
| F22-16 | Medium | `scout_field` returns `NO_CROP` on zoned stands and `sprayThresholdBlock` skips the scouting/resistance gate with no whole-field stand | source-verified |
| F22-11 | Low | `get_intercrop_status` publishes `alerts` as a count and omits whole-field cover-mix stands from `fields` | source-verified |
| F22-12 | Low | `terminate_intercrop`'s bound-terminate alternative is unreachable | source-verified |
| F22-13 | Low | `get_amendment_status.nitrogenCreditKgHa` reports the whole-window credit, not the per-tick amortised credit agronomy applies | source-verified |
| F22-14 | Low | Prepaid seed-treatment amendment now has a producer but still bypasses the amendment cap and over-application penalty | source-verified |
| F22-15 | Low | Switching tillage policy with a pending forbidden order fails as a generic invariant violation with no recovery hint | source-verified |
| F22-17 | Low | `NEEDS_INPUT_DELIVERY` is registered/advertised but never emitted; live code is `INSUFFICIENT_INVENTORY` | source-verified |
| F22-18 | Low | `plant_intercrop` ignores the crop's `interseed_allowed` flag and planting window | source-verified |
| F22-19 | Low | `set_tillage_system` description says "on later till passes" but the policy also settles every tick | source-verified |

Totals: **0 Critical, 3 High, 8 Medium, 8 Low**.

## Resolved since prior audit (source-verified in this pass)

The prior stage docs are treated as historical leads only. The following were re-derived from
current source and are **not** re-reported as open findings, except where noted:

- **F22-01, memo-substring sub-defect — resolved.** `cropPlanLedgerVariance` now filters by the
  structured `posting.fieldId` (`src/farmbench/engine/crop-plan.ts#postingFieldId`,
  `#cropPlanLedgerVariance`, line 263) instead of a memo substring. The *field-attribution*
  remainder is still open (see F22-01 above).
- **F22-03, zoned N-credit sub-defect — partially resolved.** Current
  `src/farmbench/engine/crop-operations.ts#zonedCoverTerminationNitrogenKgHa` (lines 1411–1443)
  pays an acre-weighted cover N credit for zoned stands, and
  `src/farmbench/engine/crop-zones.ts#terminateZoneCover` (lines 985–1006) writes
  `priorCropHistory`. The service-credit remainder stays open as F22-03.
- **F22-08 — resolved.** Whole-field cover termination is now guarded by
  `hasHistoryRecordForCropYear`, `withFieldHistoryOncePerCropYear` and the
  `serviceCreditPostedYearIndex` watermark (`crop-operations.ts#applyCoverTermination`,
  lines 1494–1571), so repeated terminations cannot re-bank the headline credit.
- **F22-14, "no producer" sub-defect — partially resolved.** `recordPrepaidAmendment` now has a
  live producer in `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (line 1264).
  The cap-bypass remainder stays open as F22-14.
- **New/relevant symbols are live, not dead.** `src/farmbench/engine/soil.ts#coverFractionForField`
  (callers: `soil.ts#runoffForField`, `observability.ts#getFieldStatus`,
  `agronomy-field-weather.ts`), `#nitrateLeachingKgHa` (callers: `soil.ts#nutrientMassBalance`,
  `observability.ts`, `observe-views.ts`), and
  `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` (caller:
  `crop-completion-harvest.ts#applyHarvestCompletion`) all have live callers.
- **Changed files re-read:** `soil.ts`, `crop-nutrients.ts`, `crop-completion.ts`, and
  `src/farmbench/tools/registry/intercropping.ts`.
