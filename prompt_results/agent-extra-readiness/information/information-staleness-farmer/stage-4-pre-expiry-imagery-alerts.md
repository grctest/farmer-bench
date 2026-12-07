# Stage 4: Pre-expiry imagery alerts

Does `imageryAlerts` fire before expiry rather than only after a record is stale?

- Stage gate: Effective + Observable
- Verdict: Functional (minor severity/payload issues, see [F05-02](findings-and-fixes.md#f05-02) and [F05-03](findings-and-fixes.md#f05-03))

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Warning window defined | Pass | `imagery.ts:84` `IMAGERY_EXPIRY_WARNING_DAYS = 2` |
| Fires pre-expiry | Pass | `imagery.ts:368` keeps `days <= 2`, so `days` 0..2 fire before lapse |
| Fires post-expiry | Pass | `imagery.ts:368` also keeps `days < 0` |
| Message distinguishes stale vs expiring | Pass | `imagery.ts:373-375` |
| Days-to-expiry computed from full date | Pass | `imagery.ts:104-109` via `compareInfoDates` |
| Severity reflects urgency | **Partial** | `imagery.ts:376` expired → `low`, expiring → `medium` |
| Alert carries structured field/product | **Fail** | `imagery.ts:349-356` payload has only id/message/severity/tool/daysToExpiry |

## Trace

- Tool/schema: `get_imagery_status` (read) and observation tail.
- Registration/availability: `tools/registry/imagery.ts:75-101`.
- Handler: `imageryAlerts(state)`.
- Engine mutation: read-only.
- Scheduler/Night caller: none; evaluated on read.
- Persisted state/invariants: reads `extendedSystems.imagery.orders`.
- Observation/alert: `observe-views.ts:3406`.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/imagery.ts:364`
- Evidence class: source-verified

## What works

The alert fires in the two days before expiry, which is exactly the "flag before expiry" guarantee, and names `order_imagery`.

## What is broken or missing for an AI agent

An already-stale reading is only `low` severity, same as noise, and the alert payload has no `fieldId`/`productId`, so an agent must parse the prose message to construct the `order_imagery` call.

## How to fix

Raise expired severity to `high` (or `medium` at minimum), simplify the filter to `days <= IMAGERY_EXPIRY_WARNING_DAYS`, and add `fieldId`, `productId` to `ImageryAlert`. See [findings-and-fixes.md](findings-and-fixes.md).
