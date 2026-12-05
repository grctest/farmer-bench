# Aquaculture / fish-pond farmer — agent-readiness v6 audit (source-only)

- Prompt: `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`
- Mode: **manual source audit only; runtime NOT re-probed** (no shell/tests/providers). Claims labelled source-verified / committed-artifact / historical.
- Evidence frame: seed 1 (persona example, not executed), single ruleset (README.md:13), default opening (pond-free), horizon 365 d.
- Lat reading: `lat.md/tool-catalog.md` + `tool-plumbing.md` direct; headings/relevant sections of `livestock-systems.md` (Routine procedures/aquaculture), `land-water.md`, `enterprise-economics.md`, `catalog*.md`, `finance*.md`, `scoring.md`, `marketing-channels.md` (§Fish price catalog authority:139-143 read in full), `state-model/seams/invariants`, `scheduler.md`. Prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` are **absent** under `lat.md/` (glob-verified) — doc drift noted. `lat_search` returned no results.

## Verdict
- **Overall: Partially functional** (technical, source-verified)
- **Technical:** Partially functional — build→stock→care→Night growth (120 d)→work-order harvest→sell loop is fully traced in source with a single canonical Night caller and catalog-backed provisional price. Remaining defect is F14-04 (Medium, still open): `sell_fish` ignores caller `lotId`, consumes lots FIFO, and a grade-C lot blocks the whole sale.
- **Economic:** Not verifiable — price is provisional/catalog-backed at 500 c/lb (see stage 7 arithmetic); no run executed. Source arithmetic shows positive gross margin per survivor but capital (400,000 c/acre) recovery depends on structure resale in NAV, unexecuted.

## Index
`01-orientation.md`, `02-build.md`, `03-stocking-and-care.md`, `04-growth-window.md`, `05-harvest.md`, `06-sale.md`, `07-profit-and-repeatability.md`, `findings-and-fixes.md`, `verification.md`
