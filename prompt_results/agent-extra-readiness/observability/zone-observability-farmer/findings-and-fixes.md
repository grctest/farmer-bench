# Findings and fixes - zone observability

**Verdict: READY-WITH-GAPS.** Zone alert construction and paging are live and
data-gated; the chain is not structured and offset cursors are unstable under
mutation.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Critical zone severity cannot cross into the observation

- Evidence: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` emits
  `severity: 'critical'` at stress >= 0.7 (zone-observability.ts:593-597);
  `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`
  downgrades it to `high` (zone-observation.ts:41-46) because
  `AlertObservation.severity` (`src/farmbench/engine/observe.ts`, observe.ts:2009-2012)
  has no `critical`.
- Impact: a critical zone/pen event is indistinguishable from a routine high alert in the merged feed and prompt.
- Fix: widen the severity union and stop the downgrade; the wake path already reads raw critical (zone-observation.ts:71-78).

## Medium

### F2 - Offset cursors skip/duplicate when state changes between pages

- Evidence: `paginate` next cursor is `cursor + sliced.length` over a live array
  (`src/farmbench/engine/zone-observability.ts`, zone-observability.ts:51-55).
- Impact: a concurrent row removal/insert between pages drops or repeats a row.
- Fix: keyed cursors for mutable collections, or document offset semantics.

### F3 - Cause chains are unstructured text

- Evidence: `ZoneAlert.causeChain` strings (zone-observability.ts:563-570, 599-605);
  the mapping folds them into `message` (zone-observation.ts:37-51).
- Fix: structured causes plus text.

### F4 - Stress thresholds are inline magic numbers

- Evidence: `0.4` and `0.7` literals in `buildZoneAlerts`
  (zone-observability.ts:593-597).
- Fix: named exported constants surfaced in tool output.

### F5 - Byte-identity on legacy state is claimed but untested

- Evidence: header contract (zone-observation.ts:1-5); no fixture test found.
- Fix: golden legacy observation hash.

## Low

### F6 - Past-end cursor returns a silent empty page

- Evidence: `paginate` slicing past the end (zone-observability.ts:51-55).
- Fix: explicit code or documented behaviour.

## Verified working (not findings)

- `OBS_PAGE_MAX` = 25 is enforced and over-limit is refused
  (zone-observability.ts:16, 41-81).
- Page walk is exact for a static row set; next cursor uses returned length
  (51-55).
- Legacy state yields empty slices (data-gated loops).
- Zone alerts carry enabling tools when guidance exists, and they are
  registry-validated in the observation (zone-observability.ts; enabling-tool-integrity).
