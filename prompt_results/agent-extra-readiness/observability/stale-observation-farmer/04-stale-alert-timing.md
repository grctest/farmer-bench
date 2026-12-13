# Stage 4 - Stale alert timing

Does `imageryAlerts` fire only after expiry, before it, or only at expiry?

## Contract

`lat.md/crops.md#Precision imagery and decision support`:
`IMAGERY_EXPIRY_WARNING_DAYS` (2) alerts *before* expiry so the reading can be
refreshed rather than silently going stale.

## What the source shows (verified)

`imageryAlerts` (`src/farmbench/engine/imagery.ts:364-379`):

```
days = imageryDaysToExpiry(order, now)   // expiry - now
filter: days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS
```

- Fires at `days = 2, 1, 0` and any negative value. So it fires **before**
  expiry (the suspected failure mode - "only after expiry" - is disproven), on
  the expiry day, and after it.
- The `infoNotExpired` boundary agrees: a reading with `days = 0` is still
  fresh (inclusive), and the alert says "expires in 0 day(s)".
- Wiring: `imageryAlerts` is included in `buildObservation`
  (`src/farmbench/engine/observe-views.ts:4404`) and in
  `get_imagery_status` (`src/farmbench/tools/registry/imagery.ts:97`).

## Defect

- **SO-02 (Low)** - severity is inverted: an expired reading (unusable for a
  prescription) is `low`, while a still-usable soon-to-expire reading is
  `medium` (`imagery.ts:376`). The `stale` count in `get_imagery_status`
  (`registry/imagery.ts:97`) is `imageryAlerts(...).length`, so it counts
  expiring-but-fresh orders as stale too. Because the prompt alert cap sorts by
  severity (`src/farmbench/providers/prompt.ts:217`,
  `src/farmbench/engine/observe-alerts.ts:4073-4075`), the truly stale alert is
  the first to be truncated.

## Verdict

**Timing is correct; severity and labelling are not.**
