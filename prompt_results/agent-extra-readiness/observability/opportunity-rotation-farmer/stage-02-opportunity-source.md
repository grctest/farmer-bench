# Stage 2 - Opportunity source

## Contract

`lat.md/tools.md#Observations`: a bounded `opportunities` list (up to eight,
capped by `MAX_OBSERVED_OPPORTUNITIES`) is selected from
`visibleProfitOpportunities` by descending relevance, with catalog order as
tie-break and one slot reserved for a persona-critical sell-side lever.

## What works (source-verified)

`src/farmbench/engine/profit-opportunities.ts`:

- `ProfitOpportunity` is `{id, label, tool, requires, enablingTool?}`
  (lines 11-19); `PROFIT_OPPORTUNITIES` (line 22) holds **63** levers.
- `opportunityAvailable` (502-737) gates each lever on concrete state
  (fields, inventory, livestock, apiary, structures, market, ...), with a
  `strictAvailability` option.
- `opportunityRelevance` (748-960) scores each lever from state seams -
  e.g. `sell_spot` 28 when a graded lot exists else 18 (900-905),
  `hedge_futures` 25 with a co-op/contract seam else 5 (875-878).
- `visibleProfitOpportunities` (1031-1066) maps every lever to
  `{item, index, relevance}`, filters by availability, sorts by relevance
  descending then catalog index, and rewrites the advertised tool for the
  metered power-export case. A lever whose advertised tool fails validation is
  dropped (`flatMap`, 1050-1060).
- Live callers: `engine/observe-views.ts:4679` (observation tail),
  `providers/prompt.ts:357` (tool-name curation),
  `tools/registry/profit-levers.ts:34` (full discovery tool), and
  `profit-opportunities.ts:1066` (`visibleValidatedProfitOpportunities`).

## What is broken or missing

- **O-01 (Medium):** rotation is not enforced or tested. The only structural
  guarantee is `assertOpportunityRelevanceCoverage` (1009-1028), which asserts
  that every lever id has a relevance case - not that any lever can outrank the
  always-high set into the eight-slot slice. The doc's inference "so no lever
  is permanently starved" (`tools.md:31`) does not follow from coverage.
- **O-05 (Low):** a lever with an unvalidated advertised tool silently
  disappears from the visible set (1050-1060) and from the observation
  (3641-3655), with no notice.
- Relevance is recomputed by every caller on every round (63 levers each);
  pure but duplicated work. Not a correctness defect.

## Evidence

| Claim | Source |
| --- | --- |
| 63 levers | `profit-opportunities.ts:22-737` |
| Relevance from state | `profit-opportunities.ts:748-960` |
| Sort and slice source | `profit-opportunities.ts:1031-1066` |
| Coverage assertion | `profit-opportunities.ts:1009-1028` |
| Live callers | `observe-views.ts:4679`; `prompt.ts:357`; `profit-levers.ts:34` |

Pivot-season rotation: **not re-probed**.
