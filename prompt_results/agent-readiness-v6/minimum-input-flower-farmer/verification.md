# Verification - minimum-input flower farmer

## Method

- Source-first audit of current `src/farmbench` plus non-test `lat.md/` and root README/CHANGELOG. No prior audit was treated as current authority.
- Every cited symbol was resolved with a text search against the current tree before use (all prompts' shared symbol list resolved).
- No dispatcher probe, no `bun test`, no full check chain, no live model provider. Runtime behavior is **not re-probed**.
- Fixed recorded context: seed 1, ruleset `standard`, default opening scenario, 365-day horizon, four phases/day.

## Evidence classes used

- source-verified: behavior read directly from current code/docs.
- committed-artifact: not used as proof of current behavior.
- runtime-probed: none.
- historical: prior-audit leads (e.g. MI-05/AUD-02 notes) were re-checked and not repeated as open when current source resolves them.

## Sources read

- `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, root `README.md`.
- Source: `flower-contract.ts`, `flower-quality.ts`, `crop-completion.ts` (flower completion), `crop-zones.ts` (heat group, zone harvest), `crop-quality.ts` (Night flower decay), `storage.ts` (`holdFlowers`), `infrastructure-assets.ts` (cooler), `labor.ts` (cut labour), `input-market.ts`, `postharvest.ts`, catalog JSON (`cut_flowers`, `sunflower_flowers`, `seed`, `markets`).

## Notes and limits

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` named by the prompt do not exist in the current `lat.md/` tree (60 files, none matching). Their absence is a documentation-index gap, not a source finding; current implementation map was taken from the remaining docs.
- Prompt-provided "still open" notes are leads only. AUD-02 (flower heat branch) is resolved in current source: `floweringHeatGroup` routes both flower ids and `FLOWERING_HEAT_RULES` has both keys. MI-05's decay concern is live at the Night caller (`crop-quality.ts` derives `holdingMode` from cooler condition), with the persistence nuance recorded as F93-05.
- All catalog magnitudes for flowers are `estimate`/`low` provenance, so no economic conclusion is drawn.
- No environment (EIO) failures occurred on the paths read.
