# Findings and fixes - cross-domain alert fan-in

**Verdict: READY-WITH-GAPS.** Severity sorting is real and shared, but the
severity type cannot express the top rank, zone alerts are downgraded, and the
merge neither dedupes nor caps.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - `critical` cannot be represented, and zone critical is downgraded

- Evidence: `AlertObservation.severity?: EventState['severity']`
  (`src/farmbench/engine/observe.ts`, observe.ts:2009-2012) where event severity
  is low/medium/high; `ALERT_SEVERITY_PRIORITY` nevertheless ranks `critical`
  (`src/farmbench/engine/observe-alerts.ts`, 4675-4685);
  `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` maps
  zone `critical` -> `high` (zone-observation.ts:41-46).
- Impact: a critical late-domain zone/pen alert ties with routine high alerts and can be buried.
- Fix: add `critical` to the alert severity union (or a `critical` boolean from the source), stop the downgrade, and break ties by deadline.

### F2 - Fan-in never de-duplicates

- Evidence: `src/farmbench/engine/observe.ts#buildObservation` concatenates and sorts without dedupe (observe.ts:4678-4686); dedupe exists only in `src/farmbench/providers/prompt.ts#selectPromptAlerts` (prompt.ts:282-320).
- Impact: the agent's raw view can repeat ids and inflate prompt size.
- Fix: dedupe by id at the merge, keeping the highest severity, and tag `source`.

## Medium

### F3 - Unbounded alert list, no overflow marker

- Evidence: no cap in the merge (observe.ts:4678-4686); no `alertsDropped` in the Observation.
- Fix: cap with a dropped count.

### F4 - Missing severity defaults to lowest priority

- Evidence: `alertPriority` default 4 (observe-alerts.ts:4683-4685).
- Impact: a feed that omits severity is ranked last, not flagged.
- Fix: require severity at the type/boundary.

### F5 - No feed registry or coverage assertion

- Evidence: fan-in is a hand-written concatenation (observe.ts:4678-4686).
- Fix: declarative feed registry with a coverage test.

## Low

### F6 - No merge-order/late-domain probe

- Evidence: no committed test of the fan-in contract (stage 8).
- Fix: add the synthetic merge test and a pivot-season test.

## Verified working (not findings)

- One comparator orders severity then id (observe-alerts.ts:4675-4697).
- The sort is applied once after the merge (observe.ts:4683-4686).
- Alerts are state-derived and therefore reflect late domain activation on the next read.
- Enabling tools are registry-validated before publication
  (enabling-tool-integrity).
