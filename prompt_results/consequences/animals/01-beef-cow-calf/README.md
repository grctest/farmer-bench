# Consequence audit - beef cow-calf (`beef_cow_calf`)

Source-first audit of the consequences of neglected, delayed, overcrowded, diseased or
unsaleable beef cow-calf pairs: feed/water/shelter/health omission -> condition and health loss ->
dystocia and colostrum failure -> mastitis/lameness/parasites -> cow-to-calf and herd-wide spread ->
cull downgrade, butcher refusal, disposal and year-boundary carry-over.

## Scope

- Enterprise: catalog species `beef_cow_calf` only
  (`src/farmbench/catalog/data/animals/animals.json`: purchase unit `6-40` head, housing
  `pasture + hay barn`, feed `layer-ration|hay|silage|mineral-mix`, daily feed `12` kg/head,
  daily water `50` L/head, daily manure `25` kg/head, products `beef-calf`, `cull-cow`, `manure`,
  purchase price `150000` cents/head, cycle `283 d gestation`, provenance estimate/low)
  [committed-artifact].
- Product ids: `CULL_PRODUCT_BY_SPECIES['beef_cow_calf'] = 'cull-cow'`
  (`src/farmbench/engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES`); the weaned young-stock
  product is `beef-calf` (`src/farmbench/engine/livestock-growth.ts#weanedSaleProductId`)
  [source-verified].
- Shared systems are followed only as coupling paths: reserves, disease, health, sale gate,
  processing, movements, disposal, observation, ledger and NAV.
- Out of scope: crops, general finance and weather as independent audits.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (default); repeats `2`/`3` specified but not executed |
| Ruleset | `standard` requested. **Source truth (PROMPT-DRIFT):** `src/farmbench/engine/run-config.ts#resolveRunConfig` always returns `rulesetId: 'realism_v1'`; there is no ruleset switch ([source-verified], `lat.md/architecture.md` "Rulesets and comparability") |
| Opening scenario | Canonical opening; `src/farmbench/engine/scenario.ts#LIVESTOCK` seeds only layer herd `H-001`, so a beef herd must be bought with `buy_livestock` and its generated id recorded from state |
| Observability | `full` |
| Livestock detail | `herd` requested. **Source truth (PROMPT-DRIFT):** `resolveRunConfig` hardcodes `livestock: { detail: 'individual' }`; `selection.livestockDetail` is never threaded (`resolveLivestockDetail` accepts an override but no caller passes one). Mammals keep a full individual table (`FULL_INDIVIDUAL_TABLE_CAP = 2500`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for carry-over claims |

No runtime probe was authorized: every behavioural claim below is source-derived. No seed, test,
lint, typecheck, `lat check`, full check or live provider was executed for this audit.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` at the cited symbol.
- **committed-artifact** - catalog JSON, lat.md design text, README/CHANGELOG.
- **runtime-probed** - none in this audit.
- **historical** - the prior `prompt_results/` audit in this folder, used only as a lead.

`src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is advisory and is never
credited with a death or a sale (its only caller is `cohortSurvivorProjection`, itself only
re-exported by `src/farmbench/engine/livestock.ts` with no live consumer). Mortality settles only
through `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`, and
`src/farmbench/engine/livestock-value.ts#removeHeadAndValue` is the single head/value write-down.

## Overall verdict

**Partially functional.** Separate results:

- **Technical support: partial.** The neglect chain is real and settles through the live tick:
  reserve shortfall -> `dailyMortality`/`conditionDrift` -> integer head loss and mortality debt in
  `settleMortality` -> proportional book-value write-off -> `death` movement -> disposal clock ->
  sale gate. Dystocia, colostrum, disease spread, quarantine, withdrawal, movement stamps,
  buyer refusal and paid recovery are reachable from public tools. The gaps are in classification,
  age/weight semantics, valuation and several settlement seams.
- **Economic support: partial.** Condition, cull class and welfare dock sale price, and refusal
  gates block sick/withdrawn stock. But a bought beef herd is outside the opening-relative NAV
  adjustment, its young-stock weight is read as BCS 1, processing mints full catalog inventory
  value regardless of grade, and a missed pickup leaves an uncollectible receivable on the books.

The highest-severity findings (details in `findings-and-fixes.md`):

1. A freshly bought beef herd reads body condition 1 against the market-weight target, is stamped
   `clinicalSick` (a sticky flag cleared only by a completed treatment recovery), and cannot be
   sold or bred for roughly 100+ days.
2. A herd bought after opening never receives the `livestockNavValueCents` health/condition mark-down.
3. `manage_livestock action=treat` accepts any caller `vetScriptId` string; persisted vet scripts are
   not consulted for restricted products.
4. A missed processor pickup cuts the scheduled amount but never writes down the receivable.
5. `sell_product` on livestock-product lots is not lien-aware, so pledged collateral can be sold.
6. The `wean` action reads dam age, so weaned-head tagging and its premium are unreachable for a normal bought herd (the `beef-calf` processing outlet still has a weight-derived age fallback).
7. `process_livestock` books full catalog lot value and a processing gain regardless of grade.

## Coverage checklist for the `beef_cow_calf` row

| Required dimension | Verdict |
|---|---|
| Immediate damage | Supported - reserves, condition, health, care stamps, colostrum, disease, quarantine, book value |
| Delayed degradation | Supported - multi-day condition offset, gestation loss, disposal compounding, disease severity |
| Propagation | Partial - pen SEIR and neighbour multiplier are live; shared-water contact has no caller |
| Year-boundary persistence | Supported - state carries across `advancePhase`; no silent heal; colostrum counters reset only at the next birth |
| Observation | Supported - `get_herd_status`, herd observation, reserve/care/health/predation/calving/colostrum alerts |
| Paid recovery | Partial - feed/water/vet/colostrum/treat/disposal reachable; thaw is permanently cheap, diagnostics are record-only |
| Valuation/refusal | Partial - sale gate is strong; product-sale welfare is species-wide; the `wean` action is unreachable; processing lot value ignores grade |
| Settlement | Partial - `removeHeadAndValue` and sale postings are balanced; missed-pickup receivable and lien seams leak |

## Coverage caveats

- No runtime evidence: gate 10 is source-only and marked NOT VERIFIED.
- Fire and spill for beef are the shared herd-incident seam
  (`src/farmbench/engine/species-husbandry.ts#seedHerdIncidentsFromEvents` ->
  `#advanceHerdIncidentsNight` -> `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick`);
  there is no beef-specific fire mechanic beyond it, recorded as a coverage note rather than invented.
- `lat.md/livestock-systems.md` (disposal section) and `lat.md/finance-night.md` still describe disposal
  compounding as flag-gated/realism-gated; current source is always on and never reads
  `enableDisposalCompounding`. This audit follows source (committed-artifact drift).
- The requested `herd` detail is not selectable: the run always resolves `individual`
  (`src/farmbench/engine/run-config.ts#resolveRunConfig`). Resolution changes attribution, not the
  scoring path.
- Every claim is anchored to source or a committed artifact; no tests, lint, typecheck, `lat check`,
  full checks or providers were run.
