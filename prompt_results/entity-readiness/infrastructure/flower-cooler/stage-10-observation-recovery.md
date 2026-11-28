# Stage 10 — Observation and recovery (flower cooler)

**Intent.** Observation reports load/temperature/RH/nights held/spoilage/condition/next tool; over-capacity/failed/warm rejections specific and non-destructive.

| Gate | Current source | Result |
|---|---|---|
| Observation | no cooler view; lot metadata readable only through generic storage/inventory surfaces | Fail (F-C3/F-C5) |
| Rejections | `holdFlowers` returns `NON_ORNAMENTAL_LOT`, `INVALID_QUANTITY` (specific, non-destructive), but no `COOLER_FULL`/failed/warm codes | Partial/Fail (F-C2) |
| Recovery | no cooler to repair/reload; lot remains unheld on rejection | Fail (F-C2) |

**Evidence matrix:** no cooler view [source-verified F-C3]; existing lot guards [source-verified Pass]; missing capacity/failed/warm codes [source-verified F-C2].

**Findings:** F-C2 (High), F-C3 (High). **Regression:** + (post-fix) observation shows load/setpoints/condition and next tool; - over-capacity/failed/warm entry refused without losing bunches.
