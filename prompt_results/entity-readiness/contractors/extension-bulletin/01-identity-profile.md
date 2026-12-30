# Stage 1 — Identity and published profile

Entity: `extension_bulletin` (Extension bulletin; accuracy 0.78, bias 0.02,
3-day lag, 0.25 owner-hours, 0¢, `sellsRecommendation: false`).

Evidence class: **source-verified** throughout. Runtime probe: not performed.

## Published profile

`src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (line 51)
contains exactly one `extension_bulletin` entry (line 63):

| Field | Published | Code |
|---|---|---|
| id | `extension_bulletin` | line 64 |
| kind | `extension` | `AdviceSourceKind` line 13 |
| accuracy | 0.78 | line 66 |
| bias | 0.02 | line 67 |
| costCents | 0 | line 68 |
| lagDays | 3 | line 69 |
| ownerHours | 0.25 | line 70 |
| sellsRecommendation | false | line 71 |

`src/farmbench/engine/info-network.ts#adviceSource` (line 135) finds the entry by
id and throws `RangeError: unknown advice source` for any other id.

## Dispatching surface

`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (line 271)
registers `get_advice` once, `domain: 'observe'`, `phase: '*'`,
`readOnly: false`, `agentSafe` default (admitted). It is included exactly once
in `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` line 145) and appears in
the provider-visible name list (line 223). There is no shadow or placeholder
registration.

`get_advice` with no `source` returns the published `sources` array built
directly from `PUBLISHED_ADVICE_SOURCES` with `id`, `kind`, `accuracy`, `bias`,
`costCents`, `lagDays`, `ownerHours`, `conflictOfInterest`,
`coveredBySubscription` (lines 386–405). With a `sourceId`, the handler calls
`adviceSource(sourceId)` and echoes `sourceId`, `kind`, `accuracy`, `bias`,
`conflictOfInterest`, `ownerHours`, `publishedCostCents` in the result
(lines 787–822).

## Gate: exposed — PASS

- Exactly one registry entry, provider-visible, no placeholder/shadow.
- `get_advice` is available in every phase (`phase: '*'`, no `available`
  predicate or `prerequisite` in `availableToolsForState`, lines 1092–1148).
- The schema admits `source`/`sourceId`/`source_id` and `topic` at the handler.

## Gate: reachable — PASS

- No opening-state prerequisite for `get_advice`; a fresh
  `buildStartingState` farm can call it directly.

## Open items relevant to this stage

- `EB-08` (Low): the opening observation omits the `info` slice and its
  `adviceSources`, because `buildStartingState` (`scenario.ts` line 795) seeds
  only `wellbeing` and `buildObservation` emits `infoView` only when
  `infoNetwork` exists (`observe.ts` line 5632).
- `EB-10` (Low): `source`/`topic`/`crop_id` schema properties are untyped `{}`.
