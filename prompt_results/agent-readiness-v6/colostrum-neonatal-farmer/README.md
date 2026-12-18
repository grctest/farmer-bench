# Audit index — The colostrum-and-neonatal farmer

Prompt: `prompts/scenario-prompts/67-colostrum-neonatal-farmer.md`
Target folder: `prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/`
Method: **source-first**, current `src/farmbench` and the design docs named in the prompt. No tests, no full check chain, no live model provider, no fixed-seed dispatcher probe (operator authorization not given).

## Evidence and run context

- **Run / seed / horizon:** No run was executed and no fixed-seed public-dispatcher probe was performed. Runtime behavior is **not re-probed**. All claims below are **source-verified** (or **committed-artifact** where explicitly citing a design doc). Seed `1` is the persona's suggested seed only; no profitability claim is made for it.
- **Ruleset / detail / horizon context (doc-derived, not runtime-probed):** `lat.md/livestock.md#Detail levels` states the single mode resolves `rulesetId: realism_v1`, detail `individual` via `resolveRunConfig`/`resolveLivestockDetail`; `lat.md/simulation.md#Absolute day and horizons` fixes 365 days / 1,460 ticks per crop year. This audit does **not** assume those settings were exercised at runtime.
- **Evidence labels used:** `source-verified` = derived from a current source symbol read; `committed-artifact` = derived from a checked-in design doc; `historical` = prior-audit lead only; `runtime-probed` = none in this audit.

## Overall verdict

- **Technical support: Partially functional.** The neonatal loop is wired end-to-end (orientation → colostrum → minerals → copper → dystocia → survival → settlement), but one core safety path has a conditional double-application defect, the colostrum intervention has no cash/inventory trace, a retry inflates `calvesMissed`, and two hint/schema drifts remain.
- **Economic viability: Not verifiable.** No 365-day run was permitted; source-only arithmetic cannot establish persona profitability. The only economic fact that *is* source-verified is that colostrum feeding is currently costless (finding CN-D), which is a defect in the cash trace rather than proof of profitability.

## Stage documents (one per section-3 stage)

1. [01-orientation.md](01-orientation.md) — `get_herd_status` / `get_observation`
2. [02-colostrum.md](02-colostrum.md) — `give_colostrum` / `manage_livestock action=colostrum`
3. [03-minerals.md](03-minerals.md) — `manage_livestock action=minerals` and deficiency aliases
4. [04-copper-safety.md](04-copper-safety.md) — sheep `mineral-mix` vs `sheep-mineral`, toxicity, withdrawal
5. [05-dystocia.md](05-dystocia.md) — `manage_livestock action=assist_birth` and Night calving
6. [06-survival-accounting.md](06-survival-accounting.md) — births, coverage, mortality, head/value, weaning
7. [07-profit.md](07-profit.md) — timely vs missed vs poisoned vs unassisted economics

Each stage contains the full trace (public tool/action + schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state/invariants, observation/alert, ledger/NAV settlement, exact source symbol, evidence class) and an evidence matrix.

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — 5 findings (1 High, 2 Medium, 2 Low), each with exact file/symbol fix plus positive and negative regression scenarios, and a **Resolved since prior audit** subsection for CN-A/B/C/E/F.
- [verification.md](verification.md) — resolution checks for prior items, confirmation of the still-open item at its current owner, and explicit statement of what was and was not verified.

## Re-audit guard

CN-A, CN-B, CN-C, CN-E and CN-F were checked against current source and are **not** re-reported as open. CN-D was confirmed still open at its current symbol owner (`livestock-nutrition.ts#giveColostrum` and `registry-livestock-followups.ts#colostrumFollowup`).
