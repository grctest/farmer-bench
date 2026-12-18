# Stage 5 — Provenance registers (`PROVISIONAL_REGISTER`, `SOURCE_REGISTER`)

Question: do `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` actually back the
quoted base prices, or are they dead data? Is any provisional estimate used to
quote base prices?

Design references: [[catalog-domains#Registers and realism data]],
[[provenance-integrity#Cross-linking]],
[[marketing-channels#Fish price catalog authority]],
[[validity-evidence#Coverage and methodology]].

## What works

- The registers are real and validated, not decorative:
  `SOURCE_REGISTER` (94 rows, `src/farmbench/catalog/source-register.ts`,
  line 65) is asserted at catalog assembly
  (`src/farmbench/catalog/loader.ts#buildCatalogBundle`, lines 357–369) and
  `PROVISIONAL_REGISTER` (94 rows, `src/farmbench/catalog/provisional.ts`,
  line 54) is hashed into catalog provenance
  (`loader.ts#hashCatalogProvenance`, lines 336–342).
- One base price is fully backed: the fish price.
  `fish-cents-per-lb` exists in `PROVISIONAL_REGISTER`, in
  `SOURCE_REGISTER` (line 1410) and in `REQUIRED_SOURCE_CONSTANT_IDS`
  (line 1576), has a calibration band, and is resolved at runtime by
  `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice`
  (lines 81–104), whose result is used at lines 1352, 1602 and 1614. Probe
  P6: `fish provisional row: 500`, `fish source row present: true`.
- Evidence-status reporting is honest about what it covers:
  `evidenceStatusFor` (`src/farmbench/catalog/evidence-status.ts`, lines
  52–63) returns `untracked` for an id not in the register, and
  `provenanceGapReport` (lines 99–109) lists provisional gaps.

## What is broken or missing for an AI agent

1. **No crop base price is in either register (High, F03).** Probe P6:

   ```
   seed=1 live corn quote: 460 cents
   corn provenance: catalog:corn#provenance.economics | confidence: low
   PROVISIONAL_REGISTER price rows: []
   SOURCE_REGISTER price rows: []
   evidenceStatusFor(catalog:corn#provenance.economics): untracked
   ```

   The register rows that mention prices are RMA/FSA reference prices,
   ecosystem carbon/registry fees and the supply-shock multiplier
   (`source-register.ts` `constantId`s at lines 620, 695, 738, 1174, 1193,
   1425) — none is the spot base price a crop quote is built from.
2. **Coverage checks cannot see it (Medium, F10).**
   `assertProvisionalCoverage` is called only from
   `scripts/calibration-report.ts` (lines 1264–1269) with the low-confidence
   rows *of the source register*, so it can only detect a source row missing
   from the provisional inventory. `buildCatalogBundle` never calls it.
   `assertProvisionalRegister` (lines 940–953) has only test callers
   (`tests/unit/v6-counterfactual-docs.test.ts:41`,
   `tests/unit/catalog/source-register.test.ts:119`). A crop base price that
   appears in neither register is therefore invisible to every gate.
3. **The evidence report only iterates the source register.** `evidenceStatusReport`
   (`evidence-status.ts`, lines 65–97) counts statuses over `SOURCE_REGISTER`
   only, so the `untracked` bucket is never populated for crop prices, and
   `get_observation`'s `evidenceStatusSummary` (`observe.ts`, lines 347–350)
   cannot reveal them. `provenanceGaps(crop)`
   (`src/farmbench/catalog/economics.ts`, lines 198–211) does flag
   `economics` as a gap, but its only consumer is
   `scripts/catalog_lint.ts` (line 27) — a report, not a gate.
4. **The provenance gap report is undiscoverable (Low, F15).**
   `get_observation` supports `includeProvenanceGapReport`
   (`observe.ts`, lines 323–329) but the key is absent from the provider
   schema (`src/farmbench/tools/input-schema-fallbacks.json`,
   `"get_observation":[...]`), so a model cannot discover it; only a direct
   API caller can pass it.
5. **Confidence is not carried into the compact sales slice.** The sales row
   publishes only `priceSourceId` (`observe-views.ts`, line 1353), not the
   `confidence`/`citation` fields that `marketPriceProvenance` returns.
   `get_market_prices` does expose the full record.

## How to fix

- Add one constant per crop base price (e.g. `crop-base-price-corn`) to both
  `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`, list it in
  `REQUIRED_SOURCE_CONSTANT_IDS`, and add a `CALIBRATION_BANDS` entry, exactly
  as `fish-cents-per-lb` is wired.
- In `buildCatalogBundle`, call `assertProvisionalRegister(PROVISIONAL_REGISTER)`
  and `assertProvisionalCoverage(...)` (not only in the calibration script).
- Extend `evidenceStatusReport` (or `catalogProvenanceRegister`) to enumerate
  every catalog `provenance.*` tag that is not a register id, so `untracked`
  is populated and reported.
- Add `includeProvenanceGapReport` to the `get_observation` fallback key set
  (and to `TOOL_ARG_KEYS_BY_NAME`) so the report is reachable by a model.
