# Stage 5 — Neonatal

Colostrum windows, mineral balance, copper safety and early mortality are the neonatal edge. `lat.md/livestock-systems#Nutrition and growth` names `[[src/farmbench/engine/livestock-nutrition.ts#giveColostrum]]`, `COLOSTRUM_WINDOW_DAYS`, `mineralBalancingDose` and `assessCopperPoisoning`; `lat.md/nutrient-herd-detail#Reserves and mortality` names `dailyMortality`.

## Intended behavior

Colostrum fed inside the species window should improve neonatal survival; mineral deficiencies should be diagnosable and correctable; copper dosing should be a real, settle-able risk; and early mortality should reflect neonatal care.

## What works now

- The colostrum reserve is banked at birth and is visible: probe after a cow calving returned `colostrum:{windowOpen:true, reserveL:2, ageDays:1}` from `get_herd_status`; `COLOSTRUM_LITRES_PER_CALF = 2` (`src/farmbench/engine/livestock-nutrition.ts:19`).
- `give_colostrum` is exposed (`src/farmbench/tools/registry/foundation.ts:80`, plus aliases `colostrum`/`feed_colostrum` on `manage_livestock`, `registry-livestock-followups.ts:1045-1047`), reachable and mutates state. Probe: a day-1 call with `calves:2, litres:4` fed 1 calf from the 2 L reserve, set `calvesFed:1`/`calvesMissed:1`, and a day-2 call returned `VALIDATION_ERROR: no birth inside the colostrum window`. `COLOSTRUM_WINDOW_DAYS = 1` (`livestock-nutrition.ts:21`); the tool body is at `:327-391`.
- Mineral correction is live: `mineralBalancingDose` is called by the Night tick (`livestock-nutrition.ts:120`) and `assessCopperPoisoning` by the `manage_livestock` follow-up handler (`registry-livestock-followups.ts:541`); copper toxicity commits real deaths, health loss, a vet bill and a withdrawal period (verified in the sibling colostrum-neonatal audit).
- `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:176-229`) models starvation, thirst, condition, health, thermal, crowding, disease and an `age === 'young'` bump — the live mortality path.

## What is broken or missing now

- **Colostrum has no survival effect.** `calvesFed` and `calvesMissed` are written only in `giveColostrum` (`livestock-nutrition.ts:372-373`) and the herd-care state/invariant definitions; a repo-wide search finds no reader in `dailyMortality`, `mortalityCheck`, the weaning path, or scoring. Fed and missed calves end with identical head counts and NAV. The strategy's headline edge is cosmetic. (CW-01.)
- **The 1-day window closes silently.** There is no post-birth colostrum alert in `buildObservation`; the agent must call `get_herd_status` unprompted on the exact day. The tool even suggests `evidenceTool: 'give_colostrum'` only in its own rejection payload (`registry-livestock-followups.ts:753`). Probe confirmed a day-2 call is rejected with no prior warning. (CW-07.)
- **Deficiency flags are caller-invented.** `set_mineral_deficiencies` takes labels from the agent; they are not derived from feed analysis or herd truth, and no deficiency alert reaches observation. (CW-11.)
- **Copper assessment is commit-then-report** with provisional constants and no dedicated risk-read tool; the agent can only learn toxicity after committing the dose.
- **The prompt-named `mortalityCheck` is dead code.** `src/farmbench/engine/livestock.ts:141` is explicitly labelled a superseded stub with no live caller (`livestock-tick.ts:2-5`); live mortality is `dailyMortality`. (CW-14.)
- Colostrum administration posts no ledger cost, despite the prompt framing it as "its cost". (CW-10.)

## Exact fixes

1. Make colostrum matter: in `[[src/farmbench/engine/livestock-reserves.ts#dailyMortality]]`, accept a `colostrumFed`/`colostrumMissed` input and add a neonatal mortality penalty for missed calves within the window; call it from the Night tick with `herd.colostrum`. Alternatively deduct `calvesMissed` head at weaning in `[[src/farmbench/engine/livestock-tick.ts]]`.
2. Add a `colostrum:window_open` / `colostrum:window_closing` alert in `[[src/farmbench/engine/observe.ts#buildObservation]]` that names `give_colostrum`, so the 1-day window cannot close unnoticed (CW-07).
3. Derive deficiency flags from feed/ration analysis in `[[src/farmbench/engine/livestock-nutrition.ts]]` rather than accepting caller labels, and publish a `mineral_deficiency` alert.
4. Post a small per-calving colostrum/labour cost in `giveColostrum` for cost fidelity.
5. Either wire or clearly deprecate `[[src/farmbench/engine/livestock.ts#mortalityCheck]]`; the audit docs should point at `dailyMortality`.
