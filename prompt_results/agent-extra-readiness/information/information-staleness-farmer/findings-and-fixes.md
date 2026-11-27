# Findings and fixes — information staleness

All findings are **source-verified**; no runtime probe was executed (`bun` unavailable).

## MEDIUM-1 — Advice reads are not flagged before expiry

`src/farmbench/tools/registry/info-advice.ts` sets `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS = 3)` (lines 68, 498), and `buildObservation.infoView` publishes `expiresAt` (`observe.ts:2391-2400`), but there is no `adviceAlerts` helper. `staleRead` (lines 181-198) only detects an already-expired read on a `adviceReadId` lookup and returns `STALE_ADVICE` after the fact. Imagery (`IMAGERY_EXPIRY_WARNING_DAYS = 2`) and letters (`lettersAlerts`) both warn proactively; advice does not.

**Fix:** add `adviceAlerts(state)` to `info-state.ts`/`market-advice.ts` emitting `advice:expiring:<id>` when `compareInfoDates(expiresAt, current) <= 2`, carrying source/topic, `daysToExpiry` and `enablingTool: 'get_advice'`; join it into `buildObservation` beside `imageryAlerts`.

## LOW-2 — Imagery warning window is shorter than product revisit

`imagery.ts#IMAGERY_EXPIRY_WARNING_DAYS = 2` while `IMAGERY_PRODUCTS` have 7–14 day revisit bands. An alerted agent may be unable to obtain a fresh reading before the current one lapses, and `applyImageryPrescription` hard-refuses the stale order.

**Fix:** warn at one revisit interval (per product) or suppress expiry during a pending `order_imagery` delivery.

## LOW-3 — Imagery alert names only half the refresh chain

`imagery.ts#imageryAlerts` names `order_imagery`, but refreshing a reading does not reapply it: the decision-changing step is `applyImageryPrescription` through `setVariableIrrigation` (`imagery.ts:253-296`).

**Fix:** include `followUpTool: 'apply_imagery_prescription'` in the alert payload and message.

## Verified working (no fix needed)

- `infoDate`/`addInfoDays`/`offsetInfoDays`/`compareInfoDates` implement the fixed 365-day algebra with correct year wrap and signed offsets.
- `infoNotExpired` is inclusive and is the single freshness predicate used by sensors, subscriptions, letters, consultations, imagery and advice/signal gates.
- `imageryAlerts` fires two days pre-expiry and names a registered tool; `applyImageryPrescription` refuses stale readings before charging.
- `lettersAlerts` flags arrived unrouted letters pre-due with `manage_mail`; routing invokes registered engine tools.
- Refreshing imagery/advice changes real settlement (VRI factors, bounded sale price).
