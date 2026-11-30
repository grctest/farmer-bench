# Stage 2 — Light programme

**Verdict: Reachable and persisted, but free.**

## Design intent

`lat.md/livestock.md#Poultry lifecycle and hatchery` describes the layer lighting lever; the lens asks for a real tool with bounded cost and a persisted value.

## What works

- [source-verified] `manage_poultry action=light` validates `hours` and calls `setLayerLightProgram` (`tools/registry/poultry.ts:196-215`); the schema restricts `hours` to a number and the tool accepts `herdId`/`herd_id` aliases (`:116-129`).
- [source-verified] `setLayerLightProgram` (`poultry.ts:363-394`) enforces `LAY_LIGHT_HOURS_MIN/MAX` (state invariants cap 8–18, `state/invariants-livestock.ts:272-273`), requires a laying/rearing batch, and writes `photoperiodHours` to the persisted batch.

## What is broken or missing for the agent

- [source-verified] The tool returns `costCents: 0` with no ledger posting (`poultry.ts:389-393`), so supplementary lighting is free no matter how far above seasonal day length it runs (L-02).
- [source-verified] The tool sets all matching batches' first batch only (`findIndex`, `:381-388`), so a multi-batch flock needs repeated calls; this is bounded and deterministic, not a gap.

## How to fix

- Post a bounded per-night lighting/electricity cost from `hours - STIMULATORY_LIGHT_HOURS` (or a flat metered cost) to the utilities account when the light programme is set/changed (L-02).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Light tool has 8-18 h invariants but is free (Medium). Open lens-level caveats: Medium Lighting is free (see findings-and-fixes.md).
