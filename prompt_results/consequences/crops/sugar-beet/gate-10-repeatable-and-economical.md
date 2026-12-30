# Gate 10 — Repeatable and economical

## Scope

A second season with the mandatory plow terminates without harness faults; guard paths fail safely; and technical support is reported separately from economic viability.

## Trace tuple

| Requirement | Evidence / call chain | Result |
|---|---|---|
| Two-season sugar-beet rotation reachable in 730 days | `plant_field` (day ~100) → harvest (day 263–319) → `fieldHistory` row + `plowRequiredNext` → `start_work_order operation:'till'` → `plant_field` year 2 (after year-1 till is in the current crop year) → harvest | **Pass (source-derived)** |
| Mandatory plow doesn't dead-end | `plant_field` returns `PLOW_REQUIRED` with `enablingTool:'start_work_order'`, `enablingArgs:{operation:'till', fieldId}`; a completed till in the current crop year clears `plowRequiredNext` (`crop-operations.ts:2047-2060`); the 730-day horizon contains the follower | **Pass (source-derived)** |
| Guard paths fail safely | Wrong machine scope → `IMPLEMENT_INCOMPATIBLE`; wrong unit to coop → `VALIDATION_ERROR` (or `NON_ROOT` fix); missing root quality → `NO_ROOT_QUALITY`; invalid clamp hold → `INVALID_CLAMP_HOLD_DAYS`; already protected → `PRECONDITION_FAILED`; no contract → `spot_fallback` (no hard gate); insufficient funds → `INSUFFICIENT_FUNDS` | **Pass** |
| No harness fault on replay / duplicate completion | `advancePhase`/`runTick` pure; `assertStateInvariants`; idempotent harvest summary; `ALREADY_GRADED`; `DUPLICATE_DONATION`; `incomePostedStamp` | **Pass** |
| State invariants hold at year 2 | `assertStateInvariants` runs each tick; contract/history bounds (4 seasons); safe integers; plow flag boolean | **Pass** |
| Second-season carry of unharvested legacy | **Fail:** unharvested sugar beet leaves no history row, marker or plow (F-04); only the failed stand persists and can be replanted/terminated | **Fail** |
| Defoliation repeatability | **Fail:** no defoliation operation exists, so no repeatable defoliation schedule (F-03) | **Fail** |
| Economy | Source-derived bands: 4,800 c/t base; US No. 1 at 0 % and value factor ≤ 1.2 capped by market; US No. 2 −2 %; sample −15 %; clamp protection 1,200 c; wash/pack 18 % premium (laundering, F-01); 0.8× unsigned contract fallback. Full-season realised cash/NAV is **not claimed** (no probe). | **Support present; viability not verified** |
| Support vs viability separation | The technical chain runs end-to-end for a timely crop without harness faults; whether the sugar-beet enterprise is profitable in a 365-day run is unproven because no dispatcher probe was run | **Not verifiable economically** |

## Second-season source-level trace

1. Year 1, day 100: `plant_field` sugar_beet seeds stand (`gddTarget 1550`).
2. GDD accumulates; stand reaches mature in the Sep 20–Nov 15 window; `harvest_field` mints a `t` lot, writes a yielded `fieldHistory` row and sets `plowRequiredNext:true`.
3. Year 2: `plant_field` on the same field hits `PLOW_REQUIRED` until a completed `till` (`createdTick >= yearIndex*TICKS_PER_CROP_YEAR`) clears `plowRequiredNext`.
4. Planting sugar_beet again sees `yearsSinceCrop = 1 < ROTATION_INTERVAL_YEARS.sugar_beet (3)` → `plant_field` warning `rotation_interval_short:1of3y` and `rotationPathogenPressure` > 0 → bounded quality/yield pressure.
5. No reset on rollover: `fieldHistory`, `plowRequiredNext`, clamp `storageQuality`, contracts and receivables all persist.
6. Queue/orders: a paused follower-planting order is held by `plowObligationResumeDecision` (`FIELD_NOT_TRAFFICABLE`) until till completes, with `start_work_order` as the enabling tool.

## Verdict

**Repeatable: partial.** The harvested two-season rotation with the mandatory plow terminates cleanly and guard paths fail safely. Unharvested legacy and defoliation are not repeatable (F-04, F-03). **Economical: not verifiable** without a probe; technical support is functional but separate from viability. Evidence: `source-verified`; no probe.
