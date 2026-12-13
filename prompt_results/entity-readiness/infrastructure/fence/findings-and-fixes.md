# Findings and fixes - fence infrastructure asset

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
- **Why it matters:** overdue ignores `lastInspectedDay`, so a late inspection
  leaves a phantom offset of up to 365 days next year and inflates the seeded
  failure risk of a healthy asset; the Night gate separately requires
  `clock.day >= dueDay`.
- **Exact fix:** derive the next due ordinal from the inspection ordinal
  (roll `dueDay` forward by 365 until after it) and return
  `max(0, currentOrdinal - dueOrdinal)`.
- **Positive regression:** inspected day 200, next year day 10 -> overdue 0.
- **Negative regression:** never inspected -> grows exactly 365 per year.

## INF-02 - Persisted `field.infrastructureServiceFactor` has no reader

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `applyInfrastructureServiceDerates`
  `src/farmbench/engine/infrastructure-service.ts:265-290`; only read at `:274`
  by the writer itself (grep of `src/`).
- **Why it matters:** dead persisted state implying a general service gate that
  does not exist; the fence's live consequences are the theft exposure and the
  pasture gate.
- **Exact fix:** consume it in a general field-service gate or stop persisting
  it.
- **Positive regression:** failed fence -> factor visible in a live readout.
- **Negative regression:** no assets -> unchanged field.

## INF-03 - Pasture assignment is blocked by any failed asset kind

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `validatePastureAssignment`
  `src/farmbench/engine/housing.ts:588-603`; `failedInfrastructureKinds`
  `src/farmbench/engine/infrastructure-assets.ts:1236-1247`.
- **Why it matters:** a failed grain bin or well refuses pasture though it has
  no bearing on grazing access.
- **Exact fix:** filter to fence/gate/access kinds or document the rule.
- **Positive regression:** failed fence -> refused with repair tool.
- **Negative regression:** failed grain bin -> allowed.

## INF-04 - Field-work blocking rule differs from the generic entity contract

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `infrastructureBlocksField`
  `src/farmbench/engine/infrastructure-assets.ts:1249-1261`;
  `DRAINAGE_ASSET_KINDS` `src/farmbench/engine/infrastructure-service.ts:180-185`.
- **Why it matters:** a failed fence deliberately does not pause field work; it
  blocks pasture and raises theft loss. The generic audit wording says a failed
  fence blocks work. Source behaviour is coherent, but the published rule
  should match it.
- **Exact fix:** keep the source rule and document "fence -> pasture + theft,
  not field work" in `lat.md/land-water.md`; do not add fence to
  `DRAINAGE_ASSET_KINDS`.
- **Positive regression:** failed fence -> pasture refused, theft exposure up,
  field work unaffected.
- **Negative regression:** failed ditch -> field work paused (unchanged).

## Summary
- Critical: 0
- High: 0
- Medium: 0
- Low: 4 (INF-01, INF-02, INF-03, INF-04)
