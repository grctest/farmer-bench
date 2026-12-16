# Findings and fixes — manure storage weather

Verdict **READY-WITH-GAPS**: physical storage, overflow fines, mass-conserving draws and gated compost settlement work; observability and weather coupling are thin.

## F1 [Medium] Status read returns alert ids without messages

- **Where:** `src/farmbench/engine/manure-storage.ts#manureAlerts` consumers in `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`.
- **Why:** the agent cannot tell what an alert means or which tool fixes it; the prompt notes it.
- **Fix:** include `message`, `severity` and `enablingTool` per alert.
- **Evidence:** committed-artifact (prompt note) + source-verified alert shape.

## F2 [Medium] Compost cure ignores ambient weather

- **Where:** `advanceManureStorageNight` compost block (`bernoulli(0.4, ...)` + temperature noise).
- **Why:** a frozen winter windrow cures at the same odds as a summer one; weather does not reach the compost process.
- **Fix:** scale temperature/odds by the day's mean temperature from `weatherForStateRead`.
- **Evidence:** source-verified.

## F3 [Medium] Winter spread gate is calendar-first

- **Where:** `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` fed by `applyFinishedCompost`.
- **Why:** snow cover and frozen ground are not read from the live weather, so a warm dry winter day is banned and a cold wet fall day may not be.
- **Fix:** derive snow/frozen context from the state weather read and keep the calendar as a floor.
- **Evidence:** source-verified (call path) + lat.md `weather#Daily weather` for the gate.

## F4 [Low] Overflow excess is lost, not routed

- **Where:** `advanceManureStorageNight` (`clampLossKg` path).
- **Why:** manure beyond capacity disappears after one fine, with no spill liability or second-facility routing.
- **Fix:** fill other facilities first and book a spill/containment record for the remainder.
- **Evidence:** source-verified.

## F5 [Low] Haul price is provisional and instant

- **Where:** `src/farmbench/engine/manure-storage.ts#haulManure` (`MANURE_PROVISIONAL_CENTS_PER_KG`, no delivery lag).
- **Fix:** catalog-backed price and a one-day delivery lag.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `dailyManureKg` derives accrual from calibrated per-head rates.
- **source-verified** synchronous applications are not re-debited at Night (`storageDrawn`).
- **source-verified** fill is split by headroom and overflow fines are once-per-facility with a notice.
- **source-verified** compost cure books labour hours and `applyFinishedCompost` enforces setback/winter gates with only state-issued variance.
- **source-verified** a sold haul mints a settled lot with no second cash credit.
