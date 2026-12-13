# Stage 3 - Source catalog

Verdict: **works**. Every catalogued source is reduced to published metadata
before the tool layer sees it.

## What the stage promises

`PUBLISHED_ADVICE_SOURCES` is the closed catalog; every catalogued source's
hidden truth must be withheld before it reaches the tool layer.

## What the code does

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (line 54) has
  eight sources with `id`, `kind`, `accuracy` (0.55-0.9), `bias` (0.01-0.2),
  `costCents`, `lagDays`, `ownerHours`, `sellsRecommendation`. The interface
  (`AdviceSource`, lines 25-44) has no truth field at all, so the catalog cannot
  carry hidden state into the tool by construction.
- The tool maps the catalog to a published list in
  `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`
  (361-377): id, kind, accuracy, bias, cost, lag, ownerHours,
  conflictOfInterest and a state-derived `coveredBySubscription` flag. Nothing
  else.
- `adviceSource` (info-network.ts:138-146) looks up by id and throws on unknown
  ids; the tool catches that and returns `UNKNOWN_ID` with the available list
  (info-advice.ts:435-444).

## What works

- Redaction is structural: there is no hidden-truth field on the source record
  to leak.
- The published `coveredBySubscription` flag is derived from
  `advisedVisitCostCents` (info-advice.ts:370-376), i.e. from the same
  state the charge uses (445-450), so the menu cannot claim a waiver the charge
  does not apply.
- Unknown source ids fail closed with the list of valid ids.

## Notes

- Runtime: **not re-probed**.
