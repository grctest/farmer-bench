# Verification record — apiary-to-orchard pollination-grade farmer

## Constraints honored

- **No tests or test commands** were run (`bun test`, `npm test`, the full check chain and CI
  gates were all skipped per operator instruction).
- **No live model provider / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was authorized; runtime behavior is **not re-probed**.
  All positive/negative regression scenarios in `findings-and-fixes.md` are static expectations.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the eight markdown
  deliverables in `prompt_results/agent-readiness-v6/apiary-orchard-pollination-grade-farmer/`
  were written.

## Persona actually recorded

Seed `'3'` (published counterfactual fallback), ruleset `realism_v1` (the sole ruleset),
opening `standard` (`configId: 'standard'`, single 40-acre `F-001`, `apiary: []`, no block,
cash 10,000,000c, operating line 5,000,000c), horizon 365 days / 1,460 ticks. Seed 1 or generic
reference profitability is not used as proof for this strategy. Bearing status recorded: apple
4, grape 3, peach 3, cherry 5 years to bearing; strawberry 1 year (provisional, 50% estimate
haircut). With `PERENNIAL_RUN_HORIZON_YEARS = 1`, only strawberry reports
`bearsWithinHorizon: true`.

## Docs read first (design intent)

Per prompt §1, all non-test Markdown directly under `lat.md/` was enumerated; the focused
docs read in full were `crops.md`, `enterprise-economics.md`, `weather.md`,
`validity-evidence.md`, `scoring.md`, plus the implementation-map docs `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `architecture.md`, and root `README.md` / `CHANGELOG.md`. The
Apiary section of `livestock.md` (`:45-84`) was read for contract/booking-fee intent. `plans/`
and `deferred/` were not used to establish current status.

## Source trace performed (current `src/farmbench`)

Start points: `tools/registry.ts#TOOL_REGISTRY` (`:844`), `providerVisibleTools` (`:968`),
`exportToolSchemas` (`:1157`), `availableToolsForState` (`:1054`),
`runner/tool-validation.ts#validateToolArgs` (`:252`),
`tools/registry-types.ts#normalizeToolArgKeys` (`:354`),
`runner/dispatcher.ts#invokeTool` (`:944`) / `#invokeToolCore` (`:1084`). From each public tool,
handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants were
followed.

### Required symbol checks (prompt §4)

| Required check | Current result | Class |
| --- | --- | --- |
| `bees.ts#rentedHivesForField` (`:803-829`) | Live callers: `agronomy.ts:1395` (flowering tick), `crop-completion-harvest.ts:234` (harvest), `observe-views.ts:3131`, `observe-alerts.ts:3460`, `registry/observability.ts:781`, `tools/work-order-label-checks.ts:207`. Orchard-block fields never satisfy its seam + cropStand conditions. | source-verified |
| `bees.ts#pollinationFactor` (`:688-713`) | Live via `agronomy-field-weather.ts#canonicalPollinationFactor` (`agronomy.ts:1403`, `crop-completion-harvest.ts:230`, `observe-views.ts:3127`). Gated on an annual flowering `cropStand`; no block caller. | source-verified |
| `bees.ts#pollinationSensitivity` (`:647-649`) | Live in offer generation (`registry-apiary-contracts.ts:77`), flowering check (`bees.ts:1717`) and risk readout (`bloomSprayHiveRisk`, `:657-667`). `apple`'s entry (`:623`) has no settlement caller. | source-verified |
| `apiary-gates.ts#contractBloomSpray` (`:150-181`) | Live at `bees.ts:1751`; requires a field-timed `targetFieldId` and an annual flowering field, so the block path never reaches it. | source-verified |
| `crop-completion-harvest.ts` | `harvestPollinationValueFactor` (`:217-249`) feeds `settledValueFactor` (`:1377`) for annual lots; `harvestBeeHazardFactor` (`:255-282`) is annual-only; no block consumer. | source-verified |
| `scoring.ts#computeNav` | `#collectRawSums` (`:790-877`) + `#assembleNav` (`:886-971`) count apiary, block structure and fruit-lot inventory once; single graded-lot authority confirmed. | source-verified |

### New/relevant symbols from the prompt's implementation notes

| Symbol | Current wiring | Class |
| --- | --- | --- |
| `apiary-quality.ts#driftExposureForPlacement` (`:866-873`) | **Live but observation-only**: `observe-views.ts:4358` (`ApiaryDriftGeometryReadout`) and `foundation.ts:888`. No settlement/grade caller. Not treated as an implemented spray-breach loop. | source-verified |
| `bees.ts#WATER_HAUL_CENTS_PER_L` (`:97`) | Live through `colonyWaterHaulCostCents` (`:159-163`) called by `registry-livestock-bees-actions.ts:473` and returned as `waterHaulCostCents` at `:557`. | source-verified |

### Caller sweeps worth recording

- `pollinationSensitivityForEffect` (`bees.ts:608-615`) is advisory mapping only — not a second
  multiplier (matches `lat.md/crops.md:100`).
- `CROP_POLLINATION.apple` (`bees.ts:623`) has no live settlement caller: `apple` is absent from
  `src/farmbench/catalog/data` and a block forbids a `cropStand`.
- `floweringFieldIds` (`bees.ts:1095-1110`) is built exclusively from annual stands, which is
  why both the apiary fee dock and the harvest bee-hazard path exclude block fields.
- `upsertHarvestSummary` is called from `crop-completion-harvest.ts:1707` for grain/flower lots;
  `perennial-blocks.ts#harvestBlock` does not write a harvest summary (F106-05-adjacent
  observability note, not counted as a separate finding).
- `establishBlock` (`perennial-blocks.ts:424-434`) enforces `FIELD_OCCUPIED` against a crop
  stand, making an annual pollination crop and a perennial block mutually exclusive on one
  field — the structural reason F106-03 has no in-strategy workaround.

### Resolved vs still-open, re-derived

- Resolved and **not** re-reported: apiary booking-fee/contract seams (`rentedHivesForField`,
  `contractBloomSpray` live), and single graded-lot NAV authority at `computeNav`.
- Still-open items confirmed at their current owners: F106-01 at
  `perennial-blocks.ts#PERENNIAL_PROFILES/#harvestBlock/#perennialBlockView`; F106-02 at
  `perennial-blocks.ts#harvestBlock/#perennialBlockFactor` (with `contractBloomSpray` live only
  on the fee side at `bees.ts:1751`).

## Evidence-class ledger

- **source-verified:** all stage matrices, traces, caller sweeps and findings in this folder.
- **committed-artifact:** `lat.md/validity-evidence.md` / `lat.md/scoring.md` report the
  published `docs/reference/scripted-year-baseline.json` (three seeds all unprofitable; 120
  lens counterfactuals on seed 3). Read as dated evidence only; not treated as proof that
  today's dispatcher path succeeds for this strategy.
- **runtime-probed:** none.
- **historical:** `prompt_results/agent-readiness-v6/pollination-service-apiary-farmer/` and
  `.../perennial-orchard-vineyard-farmer/` were read after the source findings were formed,
  solely to align finding IDs and avoid re-reporting resolved items.

## Evidence limitations / gaps

1. No dispatcher run means the availability/schema/phase predicates were verified statically;
   no claim is made that an actual 365-day fixed-seed attempt reaches terminal state without
   harness faults.
2. No profitability claim is made. The persona is declared but not executed; even the
   provisional strawberry lot's economics are source-derived arithmetic only.
3. The `docs/reference` figures quoted from `lat.md/` are committed artifacts, not re-computed.
4. Refusal-code registration for `FRUIT_QUALITY_REFUSAL_CODE`, `FRUIT_INSTANT_SALE_ONLY_CODE`
   and `FRUIT_FLOWER_LOT_CODE` (historical PO-01) was not re-derived; it is outside this
   strategy's core seam and is not counted among the findings here.
5. This audit does not re-adjudicate other historical orchard findings (PO-02…PO-17) except
   where they directly bear on the apiary-to-orchard seam (F106-05 ≈ PO-17).

## Deliverables in this folder

- `README.md` — index, persona, stage verdicts, severity counts, resolved summary.
- `stage-1-contract.md`, `stage-2-placement.md`, `stage-3-bloom-overlap.md`,
  `stage-4-spray-breach.md`, `stage-5-settlement.md` — one document per prompt §3 stage, each
  with an evidence matrix and the full trace.
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive/negative
  regressions, resolved-since-prior-audit subsection.
- `verification.md` — this record.
