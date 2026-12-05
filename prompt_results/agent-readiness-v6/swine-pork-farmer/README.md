# Swine / pork farmer — agent-readiness v6 audit (source-only)

- Prompt: `prompts/scenario-prompts/13-swine-pork-farmer.md`
- Mode: **manual source audit only; runtime NOT re-probed** (operator constraint: no shell/tests/providers). Claims labelled source-verified / committed-artifact / historical. No dispatcher success is claimed.
- Evidence frame: seed 1 (persona example, not executed), single ruleset per `README.md:13`, opening scenario = default farm state (`buildOpeningState` not executed), horizon 365 days / 4 phases.
- Lat reading: direct reads of `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `README.md`, `CHANGELOG.md`; headings/relevant sections of `lat.md/livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `crop-operations.md`, `environmental-systems.md`, `events-markets.md`, `marketing-channels.md`, `enterprise-economics.md`, `finance*.md`, `scoring.md`, `state-model.md`, `state-seams.md`, `invariants.md`. Files named by the prompt (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tools.md` is present but the first three are **absent** under `lat.md/` per glob) — recorded as doc drift, not consulted. `lat_search` returned no results; direct reads used.

## Verdict
- **Overall: Partially functional** (technical support, source-verified)
- **Technical:** Partially functional — acquire→feed→grow (140 kg/120 d curve)→health/breed→sell/process/cure loop is traceable handler→engine→Night→ledger in source, with shared sale gate; gaps are enum/schema drift (F13-02) and a dead published FCR helper (F13-01), plus `send_to_processing` first-herd selection (F13-03).
- **Economic:** Not verifiable — no runtime/probe run; `README.md:3` committed-artifact shows scripted reference driver unprofitable on seeds 1–3 for the crop/layer driver, which proves nothing about swine persona profit. Swine arithmetic (below) can reach market weight in-season but prices/costs are provisional/catalog mixes not executed here.

## Index
- `01-orientation.md`, `02-acquisition-and-housing.md`, `03-feeding-and-growth.md`, `04-breeding-and-health.md`, `05-welfare-housing-disposal.md`, `06-sale-and-processing.md`, `07-profit-and-repeatability.md`
- `findings-and-fixes.md` (F13-01 Low still open; F13-02 Medium; F13-03 Medium)
- `verification.md` (symbol existence/caller map, what was NOT run)
