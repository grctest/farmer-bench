# Equipment winter-lay-up farmer - audit index

Lens: winter lay-up of idle equipment - fogging, fuelling and storing machines before the frozen months, over a 365-day season.

Prompt: `prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/equipment-winter-lay-up-farmer/`

## Overall verdict

**Partially workable: lay-up is real and protective, but the agent is not the one deciding it.** The Night pass lays up every eligible machine automatically in the freeze window, posts 8,500 cents each, requires an intact covered shed with free floor space, and suppresses cold-soak while cover stands. Explicit lay-up, unlay and free draw-out tools also exist. What is broken: the automatic pass ignores the agent's request seam (it is hard-coded), uses a calendar-only freeze gate while cold damage is temperature-driven, posts without a cash guard, is silent when shed cover is lost, and skips out-of-service machines the tool can store.

## Severity counts

Critical 0 - High 2 - Medium 4 - Low 3 (9 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: no app run, dispatcher probe, test suite or model provider. Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days.

## Index

- [stage-1-orientation.md](stage-1-orientation.md) - stage 1: idle machines and lay-up state visible?
- [stage-2-deadline.md](stage-2-deadline.md) - stage 2: is the freeze threshold known and signalled early?
- [stage-3-layup-action.md](stage-3-layup-action.md) - stage 3: can the agent fog and store at a real cost?
- [stage-4-enforcement.md](stage-4-enforcement.md) - stage 4: does lay-up actually protect?
- [stage-5-cold-exposure.md](stage-5-cold-exposure.md) - stage 5: what happens to machines left out?
- [stage-6-cost-nav.md](stage-6-cost-nav.md) - stage 6: is cost settled and balanced against damage avoided?
- [stage-7-profit.md](stage-7-profit.md) - stage 7: is a fixed-seed year measured?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings and exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved / confirmed since the matching audit (re-verified in source)

- Lay-up tool registration is live: `lay_up_machine` order 72.8 (`src/farmbench/tools/registry/machinery-logistics.ts:1564-1800`), plus `unlay_machine` (`:1803`) and `draw_machine_from_layup` (`:1936`).
- The 8,500-cent balanced posting (`repairs` debit / `cash` credit) is live in both the tool (`machinery-logistics.ts:1687-1705`) and the Night pass (`src/farmbench/engine/machinery-system.ts:2530-2545`).
- Cover protection is real: cold-soak is skipped only when the referenced shed still stands above the failure threshold (`machinery-system.ts:2442-2474,2656`).
- The 0.25 cold-start band and the 4-vs-0.5 wear factor are named constants (`src/farmbench/engine/machinery.ts:206,1654`).

## Still open

- [EWL-01] Night lay-up is hard-coded automatic; the request seam is dead and `applyMachineLayUp` is private.
- [EWL-02] Lay-up deadline is calendar-only while cold damage is temperature-driven.
- [EWL-03] Night lay-up posts without a cash guard, unlike the tool.
