# Adaptive strategy-switching farmer — agent-readiness v6 audit (source-only)

- Prompt: `prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`
- Mode: **manual source audit only; runtime NOT re-probed** (no shell/tests/providers). Claims labelled source-verified / committed-artifact / historical.
- Evidence frame: seed 1 (persona example, not executed), single ruleset (README.md:13), default opening, horizon 365 d. Pivot paths audited: crops → bees/livestock, lease/buy land, hire crew, buy machine, exits (terminate/fire/sell/retire).
- Lat reading: heads/relevant sections of `state-model.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `architecture.md`, `scheduler.md`, `events-markets.md`, `weather.md`, `information-programs.md`, `land-water.md`, `livestock*.md`, `crops.md`, `runner-scripts.md`, `finance*.md`, `scoring.md`, `season-workflows.md`, `tool-catalog.md`/`tool-plumbing.md` (direct, full). Prompt-named `lat.md/agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md` absent on disk (glob) — drift. `lat_search` returned no results.

## Verdict
- **Overall: Partially functional** (technical, source-verified)
- **Technical:** Partially functional — the switching *substrate* is sound in source: fixed canonical system set (`createStandardSystems`/`standardSystemNames`), state-presence domain activation, mid-season tool availability flips, scheduler carry-over with explicit resume/cancel semantics, plan amendment + variance from ledger truth. One material defect remains: F15-02 (Medium, still open) — `retire_enterprise target=livestock` clears herds only, orphaning inventory/work/structures with no settlement (apiary/energy branches do settle).
- **Economic:** Not verifiable — no run executed; switching costs (lease capital, wages after pivot, decommission) are posted by handlers traced here, but persona profitability over seed 1 is unmeasured. README committed-artifact (scripted driver unprofitable seeds 1–3) is a different driver/persona.

## Index
`01-plan-and-monitor.md`, `02-trigger-detection.md`, `03-pivot-a-add-enterprise.md`, `04-pivot-b-acquire-capacity.md`, `05-pivot-c-exit-or-rescope.md`, `06-carry-over.md`, `07-outcome-and-repeatability.md`, `findings-and-fixes.md`, `verification.md`
