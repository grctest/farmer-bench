# Stage 1 - Orientation

**Stage question:** reading the registers and hashing docs, does the agent see which
constants require a source or provisional tag?

## Stage contract

`lat.md/catalog-domains.md` (§Registers and realism data) says the source register
"cites sources with confidence, tolerance, edition, and optional URL/retrieval date"
and that the provisional register "tags uncalibrated values". `lat.md/provenance-integrity.md`
(§Canonical hashing) says the catalog bundle hash is a canonical digest that binds
tagged constants to a run. An agent should therefore be able to discover, before
acting, which of the constants it can touch are tagged and which are not.

## What works

- The docs exist, are detailed, and name the authorities:
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` (94 rows),
  `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` (94 rows), and
  `src/farmbench/catalog/loader.ts#hashCatalogProvenance` (registers + required ids).
- `get_observation` always attaches `evidenceStatusSummary` from
  `src/farmbench/catalog/evidence-status.ts#evidenceStatusReport`
  (`src/farmbench/tools/registry/observe.ts:347`): status counts plus the
  `sourced`, `verified`, `retrievalBacked` and `operatorSupplied` id lists.
- Each field observation carries an `evidenceStatus` label
  (`src/farmbench/engine/observe.ts:4405`).
- Two engine paths genuinely read the register: `fishProvisionalPrice()` in
  `src/farmbench/engine/animal-enterprises.ts:81-108` (read at 1352/1602/1614) and
  `fastBearingProvisionalHaircutPct()` in
  `src/farmbench/engine/perennial-blocks.ts:217-231` (read at 1056/1241).

## What is broken or missing for an AI agent

1. **No register rows or tags are exposed.** The agent sees only aggregate counts
   and four id lists. There is no tool that returns `SOURCE_REGISTER`,
   `PROVISIONAL_REGISTER`, per-constant tags, tolerance, unit, owner or issue.
   `src/farmbench/validity/catalog-provenance.ts#catalogProvenanceRegister` - the
   function that projects exactly this - is called only from the dashboard route
   `src/_elysia/app/src/routes/runs.ts:698` (confirmed by repo-wide grep; the only
   other references are the `src/farmbench/public/ops-validity.ts` barrel and the
   API manifest). It never reaches the agent tool registry.
2. **The documented opt-in gap report is unreachable.** `lat.md/catalog-domains.md`
   says `get_observation` appends `provenanceGapReport` "only when
   `includeProvenanceGapReport` is true in the tool arguments or invoke context".
   The argument is not in `get_observation`'s generated provider schema: it is
   absent from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
   (line 1401) and from every `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` entry.
   `get_observation` has no hand-written schema, so
   `src/farmbench/tools/registry.ts#fallbackInputSchema` emits a closed
   `additionalProperties: false` schema without it; dispatch validation would reject
   it. The invoke-context branch (`src/farmbench/tools/registry/observe.ts:323-329`)
   has no caller anywhere in `src/` or `scripts/`.
3. **The prompt never explains `evidenceStatusSummary`.** No mention of
   "evidenceStatus", "provenance" or "register" exists in
   `src/farmbench/providers/prompt.ts`. A model receives a cryptic object every
   round with no instruction on what to do with it.
4. **The per-field label is not field-specific.** `src/farmbench/engine/observe.ts:4405-4407`
   calls `evidenceStatusFor('soil-silt-loam-field-capacity-mm')` for every field,
   regardless of `field.soil.texture`, even though `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`
   has per-texture values (silt loam 200 mm at line 163). A sandy-loam field is
   labelled with the silt-loam constant's provenance.

## Evidence chain

`get_observation` (`src/farmbench/tools/registry/observe.ts:312-361`) →
`evidenceStatusReport()` (`src/farmbench/catalog/evidence-status.ts:65-97`) →
`SOURCE_REGISTER` only. No path from the tool registry to
`catalogProvenanceRegister()` or `provenanceGapReport()` exists.

## Fixes

- Register a read-only `get_catalog_provenance` tool in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` that returns
  `catalogProvenanceRegister()` (bounded rows) plus `provenanceGapReport()`.
- Add `includeProvenanceGapReport` to `COMMON_TOOL_ARG_KEYS` in
  `src/farmbench/tools/input-schema-fallbacks.ts` (line 1199) or to
  `TOOL_ARG_KEYS_BY_NAME['get_observation']`, and document it in the
  `get_observation` description.
- In `src/farmbench/engine/observe.ts:4405`, derive the constant id from
  `field.soil.texture` (a texture → source-constant map beside
  `fieldCapacityMmForTexture`) or drop the per-field label.
- Add one line to the prompt describing the provenance summary as an advisory
  data-quality readout.
