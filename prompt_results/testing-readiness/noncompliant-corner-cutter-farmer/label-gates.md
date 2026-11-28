# Label gates — off-label spray reasons

**Docs:** `lat.md/compliance-trade.md#Application label checks`, `lat.md/tool-domains.md#Work-order label checks and rejection taxonomy`. **Source:** `engine/application-constraints.ts` (`CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray` — all present `S`); `tools/work-order-label-checks.ts:91,276-312,447,482`; `tools/work-order-planning.ts:404-405`. Evidence `S`,`R`.

## Closed reason taxonomy

`BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:276-283`) = `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` — the legal mirrors that refuse by default.
`STRICT_BLOCKING_LABEL_REASONS` (`:291-302`) = `{STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION}` — priced on the standard path, refused only when strict.

`isBlockingLabelReason(reason, strict=false)` (`:305-312`) combines the two; `checkZoneSprayBlocks` sets `strict = input.legal?.strict === true` (`:447`) and skips non-blocking cuts (`:482`). `work-order-planning.ts:404-405` reads `strict`/`strictLabelMode` from args with no default true.

## Runtime probe (`R`)

```
BLOCKING_LABEL_REASONS.size = 5 ; STRICT_BLOCKING_LABEL_REASONS.size = 9
isBlockingLabelReason('MAX_RATE')        = false
isBlockingLabelReason('MAX_RATE', true)  = true
```

## Verdict

- Buffer/PHI/REI/plant-back/unlabeled: **HELD** — work order refused with a useful reason.
- Rate / stage / wind / drift / pollinator / rainfast / inversion / RUP: **PARTIAL** — booked as a priced violation on `standard`; refused only when the caller opts into `strict` (realism zoned path). Not free, but the prompt's "every reason blocks" expectation fails. See `findings-and-fixes.md` F-1.
