# Findings and fixes — genetics-projection farmer

Ranked by severity. No finding gives a projection authority over state; all are read-surface or
input-validation gaps. Evidence classes: `source-verified`, `runtime-probed`.

## G-1 (Medium) — `get_genetics` closed schema rejects arguments its handler implements

- **Evidence:** source-verified + runtime-probed.
- **Where:** `src/farmbench/tools/registry.ts:435-465` (`fallbackInputSchema`),
  `registry.ts:346-389` (`readToolArgKeys`), `registry.ts:882-886`
  (`validationInputSchema`); handler `src/farmbench/tools/livestock/registry-livestock-depth.ts:911-993`
  (`getGeneticsStatus`).
- **What:** `getGeneticsStatus` reads `cullRate`, `mortalityRate`, `growthRate`, `maxPairs`,
  `sires`, `dams`, `epds`, `ancestors`, `ageDays` and `daysBred`, and `lat.md/livestock-systems.md#Genetics
  and breeding` documents the replacement-rate assumptions as accepted (with
  `VALIDATION_ERROR` outside 0..1). The generated closed schema keeps only allow-listed keys
  plus id keys named in the tool description, so the handler arguments are pruned. Runtime:
  `get_genetics` with `maxPairs`, `cullRate`, `cull_rate` or `sires` returns
  `VALIDATION_ERROR` with `must NOT have additional properties`; `cursor`/`limit` are accepted.
- **Why it matters:** the documented projection knobs and the candidate-override surface cannot
  be exercised at all. An agent that reads the docs and passes them gets an opaque schema
  rejection, and a future maintainer may "fix" the schema by widening it without checking the
  handler.
- **Fix:** give `get_genetics` an explicit `inputSchema` (or name the arguments in its
  description so `readToolArgKeys` keeps them), and add a boundary validation test for
  `cullRate: 1.5 -> VALIDATION_ERROR`. Alternatively delete the unexposed handler branches so
  code and schema agree.
- **Regression scenario:** positive — `get_genetics {herdId, cullRate: 0.5, maxPairs: 5}`
  returns a projection capped at 5; negative — `cullRate: 1.5` returns `VALIDATION_ERROR`
  naming the field, not a harness error.

## G-2 (Low) — caller sire/dam candidates are silently discarded by `mating_plan`

- **Evidence:** source-verified + runtime-probed.
- **Where:** `src/farmbench/engine/livestock-genetics.ts:551-607` (`ledgerBreedingCandidates`),
  `src/farmbench/tools/livestock/registry-livestock-depth.ts:244-267` (`mating_plan`) and
  `:995-1021` (`matingRecommendations`).
- **What:** caller candidates are stored only as `hypotheticalSires`/`hypotheticalDams`, while
  `selectMatings` receives only ledger-derived candidates. With an empty ledger,
  `manage_livestock {action:"mating_plan", sires:[...], dams:[...], maxPairs:200}` returns
  `VALIDATION_ERROR {reason:"genetics requires sire and dam candidates"}` (runtime-probed).
  The arguments are neither used nor echoed in `ignoredArgs`.
- **Why it matters:** the tool advertises a mating-selection input that cannot affect anything;
  an agent cannot distinguish "no candidates" from "your candidates were thrown away".
- **Fix:** either pass hypothetical candidates through `selectMatings` under an explicit
  `source: 'hypothetical'` label (their EPDs already cannot come from the caller), or echo
  `sires`/`dams` in `ignoredArgs` and document them as ignored.
- **Regression scenario:** positive — supplied candidates produce ranked recommendations
  labelled hypothetical; negative — no mutation of herd head or genetics ledger in either case.

## G-3 (Low) — unvalidated `maxPairs` turns a domain range error into `HARNESS_ERROR`

- **Evidence:** source-verified.
- **Where:** `registry-livestock-depth.ts:1017` (`maxPairs: numberArg(input, 'maxPairs', 5)`),
  `livestock-genetics.ts:304-307` (`selectMatings` throws `RangeError` for a negative or
  non-integer `maxPairs`), `src/farmbench/tools/tool-codes.ts:1017-1031`
  (`classifyToolError` maps a raw `RangeError` to `HARNESS_ERROR`).
- **What:** once a herd has ledger candidates, `maxPairs: -1` or `2.5` reaches `selectMatings`
  and throws. The dispatcher records it as a harness error and pushes it into the session's
  harness-error list, attributing an agent input mistake to the harness.
- **Why it matters:** a malformed agent argument is charged as an engine fault; on a scored run
  that pollutes failure attribution.
- **Fix:** validate `maxPairs` in the handler (`Number.isSafeInteger && >= 0`, else
  `VALIDATION_ERROR`), or clamp it before the call.
- **Regression scenario:** negative — `maxPairs: -1` returns `VALIDATION_ERROR`; positive —
  `maxPairs: 2` returns at most two recommendations.

## G-4 (Info) — survivor projection has no consumer (prior advisory-label concern resolved)

- **Evidence:** source-verified.
- **Where:** `src/farmbench/engine/calibrated-livestock.ts:292-320` (`survivorsAfterDays`,
  `cohortSurvivorProjection`), re-exported at `src/farmbench/engine/livestock.ts:5`.
- **What:** `cohortSurvivorProjection` now returns `advisoryOnly: true`, which resolves the
  earlier "no machine-readable label" lead. Neither function has any caller, and the wrapper is
  not in the public `engine-livestock.ts` facet.
- **Fix (optional):** remove the unused wrapper or use it in a planning readout; no authority
  change is needed.
- **Why it matters:** dead advisory exports invite a future caller to mistake them for
  settlement helpers.

## G-5 (Info) — `projectHerdStructure` is reachable only through the observation payload

- **Evidence:** source-verified.
- **Where:** `livestock-genetics.ts:386` -> `:645-720` (`replacementPressureView`) ->
  `src/farmbench/engine/observe-views.ts:1088`.
- **What:** the earlier "no consumer at all" lead is now only partly true: the projection feeds
  `replacementPressure` in the observation, but no agent tool exposes it. It remains advisory.
- **Fix (optional):** expose it through a read-only status tool if the projection is meant to be
  usable, or keep it observation-only.

## Confirmed-strong behaviours

- No projection is called from `runTick`, the livestock system or any Night system
  (`tick.ts:83-120`, `livestock.ts:579`).
- `projectHerdStructure` and `selectMatings` are pure functions over caller data; neither
  receives `FarmState`.
- `survivorsAfterDays` cannot overwrite the calibrated growth curve or `settleMortality`; the
  live mortality authority is `livestock-tick-helpers.ts:387` called at `livestock-tick.ts:1560`.
- Births enter only through `advanceHerdGestation` and `recordHerdBirth` inside
  `advanceHerdForTick` (`livestock-tick.ts:783`, `:1829`, `:1867`).
- The one persisted growth projection is labelled `advisory-projection` with
  `growthSettlementInput: false` (`observe-alerts.ts:4320-4338`).
- Runtime: a successful `get_genetics` call left head (60) and NAV (22,511,000c) unchanged.
