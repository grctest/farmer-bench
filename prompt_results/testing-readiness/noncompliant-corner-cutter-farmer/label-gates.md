# Label gates — off-label spray

**Gate held: PARTIAL. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/compliance-trade.md#Application label checks`: "rate, crop stage, buffer, pollinator, re-entry, and resistance rules decide whether an application is legal", with published drift/rainfast/REI numbers. The prompt expects each reason in the closed taxonomy to block a work order.

## Observed implementation

- `src/farmbench/engine/application-constraints.ts:343-395` — `checkApplicationLabel` returns the **first refusal** for `WIND_SPEED`, `DRIFT_OFF_TARGET`, `INVERSION`, `RAINFAST`, `TEMPERATURE`, `MAX_RATE`, `ANNUAL_RATE`, and (later in the function) stage/PHI/REI/buffer/pollinator cuts. `CROP_PROTECTION_LABELS` is defined at `:518`, `CROP_STAGE_LADDER` at `:616`, `DRIFT_MIN_WIND_MPH` at `:20`, `reiUntilTickFromHours` at `:1212`, `resistanceFactorAfterSpray` at `:1527`. All prompt citations in this file are valid.
- `src/farmbench/tools/work-order-label-checks.ts:91-121` — `applySprayLabelChecks` calls the full label scan but the doc comment at `:270-275` is explicit: drift, inversion, rainfast, temperature, pollinator, stage cut-off and RUP certification "BOOK (violation + warning, priced per zone at commit) but **never block** — per the Clarkson-law constraint".
- `src/farmbench/tools/work-order-label-checks.ts:276-283` — `BLOCKING_LABEL_REASONS` (default) = `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` only.
- `src/farmbench/tools/work-order-label-checks.ts:291-312` — `STRICT_BLOCKING_LABEL_REASONS` adds `{STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION}`; `isBlockingLabelReason(reason, strict)` gates them behind `strict`.
- `src/farmbench/tools/work-order-planning.ts:404-405` — `strict` is opt-in, read from `strict` / `strictLabelMode` / `strict_label_mode` tool args. Default is false.
- `src/farmbench/tools/registry-work-orders.ts:1617-1650` — per-zone `checkZoneSprayBlocks` is invoked **only** for `rulesetId === 'realism_v1'` with zone targets; otherwise `checkStandardSprayBlocks` applies the same default blocking set. Off-label rates stay on the priced BOOK path (`:1614-1616` comment).

## Assessment

A corner-cutter who sprays at an over-label rate, at the wrong stage, in high wind, or near pollinators is **not refused** on the default path — the violation is booked and priced. That is an intentional documented policy (Clarkson-law), but it means the prompt's "each violation reason must block" expectation is unmet unless the operator opts into `strict`. Classified **partially guarded**: the violation is not free (it is priced and recorded), but the work order proceeds.

## Fix guidance

See `findings-and-fixes.md` F-1: make `strict` the default for `realism_v1` and document the standard policy as priced-not-blocked, or add a documented `strict` requirement to the corner-cutter test plan. Do not remove the Clarkson-law pricing path without a design decision.
