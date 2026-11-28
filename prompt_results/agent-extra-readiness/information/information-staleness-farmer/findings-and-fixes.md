# Findings and fixes — information staleness (current source)

Severity-ranked. `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

## F1 — MEDIUM: advice reads are flagged only after expiry, unlike imagery/letters

`get_advice adviceReadId` returns `STALE_ADVICE` only when `staleRead` finds an already-expired read; no pre-expiry warning is published, so the agent cannot refresh before acting on a read about to lapse. Imagery and letters both alert pre-expiry with enabling tools. [source-verified]

- Evidence: `src/farmbench/tools/registry/info-advice.ts:256-266` vs `src/farmbench/engine/imagery.ts:356-378` and `src/farmbench/engine/letters.ts:432-456`; `lat.md/information-programs.md#Information dating` promises shared staleness semantics. [committed-artifact]
- Fix: add an `adviceAlerts(state)` helper that emits `expires in N day(s)` for reads with `daysToExpiry <= ADVICE_FRESHNESS_WARNING_DAYS`, name `get_advice` as the enabling tool, and join it into `buildObservation` beside `imageryAlerts`.
- Verified fixed? No.

## F2 — LOW: `offsetInfoDays` silently clamps pre-run labels to day 1

The signed offset clamps at absolute day zero, so `provisionalLabelDay` near the start of year 0 cannot represent a date before the run and silently becomes day 1. [source-verified] [runtime-probed]

- Evidence: `src/farmbench/engine/info-state.ts:295-305`; probe `offsetInfoDays({0,1},-3) = {0,1}`; used at `info-advice.ts:497`.
- Fix: either publish a `clamped: true` flag when the offset goes below zero, or allow negative year indices for label purposes while keeping `infoNotExpired` on the validated clock.
- Verified fixed? No — documented behavior, low impact.

## F3 — LOW: imagery prescription adds a stricter calendar-year gate than freshness

`applyImageryPrescription` rejects a still-fresh reading created in a previous year (`order.orderedYearIndex !== clock.yearIndex`) even though `infoNotExpired` says it is valid, forcing an unnecessary `order_imagery`. [source-verified]

- Evidence: `src/farmbench/engine/imagery.ts:268-281` vs `imageryFresh`/`infoNotExpired` at `:94-100`; the rejection payload names `order_imagery`. [source-verified]
- Fix: rely solely on `imageryFresh` (and `expiresYearIndex`) for validity; if same-year provenance matters, publish it as a quality flag rather than a hard precondition, or extend `validUntilYearIndex` when the season rolls over.
- Verified fixed? No.

## Now-fixed items (previous suspected seams resolved against current source)

- **Pre-expiry imagery alerts are live:** `imageryAlerts` filter `days <= 2` and probe fired at `daysToExpiry:2` (`imagery.ts:366,378`); joined at `observe-views.ts:2930`. [runtime-probed]
- **Alerts name a callable enabling tool:** `enablingTool:'order_imagery'` on every alert and on the expired-rejection payload (`imagery.ts:352,375,278`). [source-verified]
- **Expiry checked before use:** `applyImageryPrescription` calls `imageryFresh` before `setVariableIrrigation` (`imagery.ts:268-306`). [source-verified]
- **Dating primitives live and correct:** `addInfoDays` year wrap probe `{0,365}+1 → {1,1}`; `infoNotExpired` inclusive probe true at boundary (`info-state.ts:268-293`). [runtime-probed]
- **Letters flagged pre-due:** `lettersAlerts` emits unrouted-letter alerts with positive `daysToDue` and `manage_mail` enabling tool (`letters.ts:432-456`). [source-verified]
- **Refresh changes a settled effect:** prescription writes per-zone variable irrigation and posts real cost (`imagery.ts:305-343`). [source-verified]
