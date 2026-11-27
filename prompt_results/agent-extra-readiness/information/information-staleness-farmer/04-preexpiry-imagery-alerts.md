# Stage 4 — Pre-expiry imagery alerts

**Question:** does `imageryAlerts` fire before expiry rather than only after a record is stale?

**Source-verified — yes.** `src/farmbench/engine/imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS = 2` (line 82). `#imageryDaysToExpiry` (lines 99-103) uses `compareInfoDates(imageryExpiry(order), now)`, and `#imageryAlerts` (lines 356-371) filters orders where `days < 0 || days <= 2`. Messages distinguish "expires in N day(s)" (medium severity) from "is stale" (low), and every alert carries `enablingTool: 'order_imagery'` and `daysToExpiry`.

**Live wiring:** `imageryAlerts` is consumed by `src/farmbench/engine/observe-views.ts` and by `src/farmbench/tools/registry/imagery.ts#get_imagery_status`, so an agent sees the warning in its observation and on demand. `applyImageryPrescription` (lines 253-296) refuses a stale/out-of-year order with `PRECONDITION_FAILED` + `enablingTool: 'order_imagery'`, and refuses a field with no zones with `NO_MANAGEMENT_ZONES` + `soil_test` — so the named enabling tool is registered and actionable.

**Verdict:** functional. No finding. **Optional polish (Low):** a 2-day warning is shorter than the 7–14 day product revisit bands (`IMAGERY_PRODUCTS`), so an agent may be unable to obtain a fresh reading before expiry; consider warning at one revisit interval.
