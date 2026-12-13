# Verification - high-input premium flower farmer

## Method

- Source-first against current `src/farmbench` and non-test `lat.md/` plus root README/CHANGELOG. No prior audit treated as current authority.
- Every prompt-cited symbol was resolved in the current tree before use (`TRANSPLANT_CROPS`, `protectedYieldFactor`, `frostBufferC`, `greenhouseDiseaseFactor`, `CROP_POLLINATION`, `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`, `contractBloomSpray`, `POLLINATION_EFFECT_SENSITIVITY`, `settleDueCollections`, `buyerStandingBlock`, `detailedNavSync`, `assertGreenhouseState`, `assertExpansionState`, `domainObservationAlerts` - all present).
- Fixed recorded context: seed 1, `standard` ruleset, default opening scenario, 365-day horizon.
- No dispatcher probe, no test suite, no check chain, no live provider. Runtime behavior is **not re-probed**.

## Evidence classes

source-verified (current code); committed-artifact (none used as current proof); runtime-probed (none); historical (prompt's "still open" leads, re-checked).

## Sources read

- `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/precision-agronomy.md`, `lat.md/spatial-realism.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, root `README.md`.
- Source: `transplants.ts`, `protected-cultivation.ts`, `greenhouse-climate.ts`, `bees.ts`, `apiary-gates.ts`, `crop-completion-harvest.ts`, `flower-contract.ts`, `flower-quality.ts`, `infrastructure-assets.ts`, `postharvest.ts`, `markets.json`, `seed.json`.

## Limits and notes

- Prompt-named map docs `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` are absent from the current tree; that is a documentation-index gap, recorded, not a source finding.
- HI-04 (flower ids in `TRANSPLANT_CROPS`) and HI-05 (`CROP_POLLINATION` flower entries) are confirmed resolved in current source. AUD-02 is also resolved (flower heat rules exist).
- No EIO environment failures occurred.
