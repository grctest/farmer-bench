# Findings and fixes - ditch infrastructure asset

Ranked Critical / High / Medium / Low. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. All findings source-verified; none
runtime-probed.

## INF-01 - Overdue clock disagrees with the due-day gate after a late inspection

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `infrastructureOverdueDays`
  `src/farmbench/engine/infrastructure-service.ts:103-115`; Night gate
  `src/farmbench/engine/infrastructure-assets.ts:3236-3241`; pinned by
  `tests/unit/asset-fixes-infrastructure.test.ts:150-186`.
- **Why it matters:** overdue is `(year - originYear)*365 + day - dueDay`, so an
  inspection after the due day (origin year set, day ignored) leaves up to a
  year of phantom overdue in the next year, inflating the seeded failure risk
  even for a condition-100 asset. The Night roll and due notice are separately
  gated on `clock.day >= asset.dueDay`, so the two authorities disagree in the
  first part of the year.
- **Exact fix:** derive the next due ordinal from the last inspection ordinal
  (`lastInspectedYearIndex*365 + lastInspectedDay`), rolling `dueDay` forward
  by 365 until it exceeds that ordinal, then
  `max(0, currentOrdinal - dueOrdinal)`.
- **Positive regression:** inspected day 200, next year day 10 -> overdue 0.
- **Negative regression:** never inspected, registered day 10 -> overdue grows
  by exactly 365 per year (existing test stays valid).

## INF-02 - Persisted `field.infrastructureServiceFactor` has no reader

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** writer `applyInfrastructureServiceDerates`
  `src/farmbench/engine/infrastructure-service.ts:265-290`; declaration
  augmentation `infrastructure-service.ts:20-25`; the only read is the
  writer's own `(field.infrastructureServiceFactor ?? 1) !== generalFactor`
  comparison at `:274` (grep of `src/`).
- **Why it matters:** the general per-field derate is persisted every time the
  asset inventory changes but nothing consumes it - dead state that suggests a
  live service gate which does not exist (the drainage-specific
  `drainage.assetServiceFactor` is the one actually consumed by tile drainage,
  `src/farmbench/engine/tile-drainage.ts:185-203`).
- **Exact fix:** consume it in the general field-service gate (e.g. machinery
  access/field-work checks) or stop persisting it and keep only the drainage
  factor.
- **Positive regression:** failed ditch -> `field.infrastructureServiceFactor`
  < 1 appears in a live readout and changes a gate.
- **Negative regression:** no assets -> field unchanged (factor absent).

## INF-03 - Pasture assignment is blocked by any failed asset kind

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `validatePastureAssignment`
  `src/farmbench/engine/housing.ts:588-603`; `failedInfrastructureKinds`
  `src/farmbench/engine/infrastructure-assets.ts:1236-1247`.
- **Why it matters:** a failed grain bin, well or barn on the field refuses
  pasture with `PASTURE_ASSET_FAILED` although it has nothing to do with
  grazing access. Fail-safe but overbroad and it blames infrastructure
  generally.
- **Exact fix:** filter to fence/gate/access kinds in the pasture validator (or
  publish the rule as deliberate in its doc comment).
- **Positive regression:** failed fence -> pasture refused with repair tool.
- **Negative regression:** failed grain bin -> pasture allowed.

## Summary
- Critical: 0
- High: 0
- Medium: 0
- Low: 3 (INF-01, INF-02, INF-03)
