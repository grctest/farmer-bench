# Stage 1 — Orientation

Before the sale, the agent needs to see the barley lot's grade, moisture, protein and germination, the malting contract terms, and an enabling tool to claim the premium. The read surface is mostly healthy: `get_inventory` returns whole lot objects including `harvestReport`, `get_specialty_terms` publishes the contract text, and `get_malting_n_guidance` returns the state-derived protein response surface. What is missing is a single pre-sale malting-acceptance readout: no observation reports the computed protein band, germination or the reason a lot will settle as feed, and the field status tool never exposes the recorded `proteinInputs`.

## What works

- `get_inventory` returns the raw inventory rows (`src/farmbench/tools/registry/observe.ts:339-362`, `optionalPage` at `:72-81`), so a barley lot carries `grade`, `moisturePct`, `valueCents`, `seedLot` and `harvestReport.proteinPct`/`germinationPct` written by harvest (`src/farmbench/engine/crop-completion.ts:1119-1137`). [[lat.md/events-markets#Markets and prices]]
- `get_specialty_terms` is a live read-only tool (`src/farmbench/tools/registry/markets-specialty.ts:484-524`) returning `SPECIALTY_PROGRAMME_TERMS`, whose `malting_barley` entry publishes the 9–12.5% protein, ≤13.5% moisture and ≥95% germination obligations and reject-to-feed traps (`:477-497`). [[lat.md/marketing-channels#Specialty contracts]]
- `get_malting_n_guidance` is registered and read-only (`src/farmbench/tools/registry/observability.ts:1154-1242`): it computes the protein response surface from `field.soil.nitrogenKgHa`, lists the in-band N rate, and derives germination from a real seed-lot record with `enablingTool:'order_input'` when none exists. [[lat.md/crops#Nutrients and fertilizer]]
- `get_field_status` exposes `cropQuality`, `fieldHistory` (last four crops), soil N and stage (`src/farmbench/tools/registry/observability.ts:186-235`). [[lat.md/marketing-channels]]
- `buildObservation` advertises a `specialty_sale` opportunity whose `tool` is `settle_specialty_contract` (`src/farmbench/engine/profit-opportunities.ts:42-46,323-332`; assembled at `src/farmbench/engine/observe.ts:1768,1863-1870`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- `FieldObservation` and `get_field_status` never expose `proteinInputs` (rate, timing, soil N, predicted protein): the write is at `src/farmbench/engine/crop-operations.ts:261-280`, but the read rows at `observability.ts:186-235` omit it. The agent cannot see its N programme's predicted protein before harvest.
- There is no tool that reports `maltingBarleyQuality`'s `accepted`, `valueFactor` or `reason` (`src/farmbench/engine/crop-quality.ts:665-703`). The only published acceptance helper is for N guidance; the agent must infer acceptance from lot `grade` and raw report fields.
- `buildObservation` slices opportunities to `MAX_OBSERVED_OPPORTUNITIES = 8` (`src/farmbench/engine/observe.ts:45,1863-1864`). `specialty_sale` is sorted by relevance (`profit-opportunities.ts:518-519,526-540`) and can appear, but there is no guarantee it survives the slice when higher-relevance risk/custom-work items (25) fill it.
- The fallback schema for `settle_specialty_contract` does expose `lotId`, `contractKind`, `malting`, `proteinPct`, `moisturePct`, `germinationPct`, `buyer` and `deliverySlot` (`src/farmbench/tools/input-schema-fallbacks.json:1`, key `/tools/settle_specialty_contract`), but `maltingPriceCentsPerBu`/`feedPriceCentsPerBu` are also offered even though settlement ignores them, inviting wasted or misleading calls.

## How to fix

- Add `predictedProteinPct`, `nitrogenTiming` and `maltingAccepted`/`maltingReason` to the `get_field_status`/`get_inventory` rows, sourced from `field.proteinInputs` and a live call to `maltingBarleyQuality`; this makes the quality the settlement will use directly observable.
- Pin `specialty_sale` into the observation slice whenever a barley lot exists, or raise `MAX_OBSERVED_OPPORTUNITIES`, so the enabling tool never depends on relevance ordering.
- Remove ignored price arguments from the fallback schema, or return them in `ignoredArgs` with a short reason so the agent learns not to re-send them.

## Evidence

Source-verified: `observe.ts:72-81,339-362,44,1768,1863-1870`; `observability.ts:1154-1242,186-235`; `markets-specialty.ts:477-497,484-524`; `crop-completion.ts:1119-1137`; `crop-quality.ts:665-703`; `crop-operations.ts:261-280`; `profit-opportunities.ts:42-46,323-332,518-540`; `input-schema-fallbacks.json:1`. Seeded malting probe unavailable (CLI rejects the malting driver; see folder README).
