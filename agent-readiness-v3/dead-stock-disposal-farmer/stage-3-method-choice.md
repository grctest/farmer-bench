# Stage 3 — Method choice

## Intended behavior

The agent should choose a disposal method with an explicit cost, pathogen, and disease-introduction trade-off, and that choice should be settled through the ledger. `lat.md/livestock-systems.md#Predation and barn hygiene` states that `src/farmbench/engine/predation.ts#chooseDisposalMethod` records a "dead-stock disposal choice" and that `#predationIntroductionMultiplier` feeds the disease-introduction path. `lat.md/tool-domains.md#Schema fallbacks` promises method arguments are expressible through generated schemas. Section 4 asks specifically whether `manage_predation` disposal actions and method/timing arguments are "settled with ledger postings."

## What works now

Two tools accept a method through the public dispatcher and both returned `OK`/`COMPOST_COLD` as designed: `manage_predation action=dispose, method=render|compost|bury` (`src/farmbench/tools/registry/predation.ts:70-88`) and `husbandry_task task=dispose, method=renderer|compost` (`src/farmbench/tools/registry/animal-care.ts:325-398`). The latter posts real money: 5,000c renderer or 1,500c compost, plus the 2,500c care spec, to `losses` via `payCost` (`:383-397`). `manage_predation action=status` echoes the chosen method. The chosen method *does* affect two engine calcs: `predationRisk` multiplies kill probability by 1.1 for `compost` (`src/farmbench/engine/predation.ts:244`) and `predationIntroductionMultiplier` adds 0.1 for `bury` (`:481`), which flows into `advanceHerdDisease` (`src/farmbench/engine/livestock-tick.ts:493`).

## What is broken or missing now

**The two method taxonomies are disconnected.** `manage_predation` accepts `render|compost|bury`; `husbandry_task` accepts `renderer|compost` and rejects `render`/`bury` with `VALIDATION_ERROR` (`src/farmbench/tools/registry/animal-care.ts:330-335`). `chooseDisposalMethod` writes only `herd.predation.disposalMethod` and returns `costCents: 0` (`src/farmbench/engine/predation.ts:303-318`, line 316); it does not record a `dispose` care task and does not post a ledger entry. A source-wide search shows `disposalMethod` is read only by `predation.ts:244` and `:481` plus the status echo at `src/farmbench/tools/registry/predation.ts:112`. The seed-1 probe confirmed: `manage_predation dispose method=bury` returned `OK` with no cash change, no ledger posting, and `dispose` care-task count still 0; the disposal clock remained unsettled until a separate `husbandry_task dispose` call. So the method the persona "chooses" in the predation tool has no cost, no settlement, and does not clear the carcass.

**The actual disposal action does not persist its method.** `husbandry_task dispose` reads `input.method` (default `renderer`), charges accordingly, and returns `method`/`methodCents` in `data` (`src/farmbench/tools/registry/animal-care.ts:354-360`), but never writes a method to herd state. `chooseDisposalMethod`'s stored value is therefore never consulted when money is charged; the method trade-off the agent sees in `manage_predation status` is cosmetic relative to settlement.

**Perverse cost/risk trade.** Compost is the cheaper settled method (1,500c vs 5,000c) yet raises predation kill probability by 1.1x (`predation.ts:244`), while burial *reduces* disease introduction by 0.1 (`predation.ts:481`) but is not even accepted by the settling tool. The advertised "best cost-risk trade" cannot be expressed: the cheap method increases loss risk, and the low-pathogen method cannot be booked.

**Compost gate is asymmetric.** `husbandry_task` compost requires a `bedding` care task within 30 days (`src/farmbench/tools/registry/animal-care.ts:361-382`); the seed-1 probe on a fresh herd returned `COMPOST_COLD` even though `manage_predation dispose method=compost` had already returned `OK`. The no-cost tool advertises a method the settling tool refuses.

**Misleading economics.** The dispose result reports `costCents: 2500` (the care spec) while the ledger was debited 7,500c (`2,500 + 5,000`) — probe confirmed. The agent is told the wrong price (DS-11).

## Exact fixes

1. Unify the taxonomy: accept `render` and `renderer` as aliases in `husbandry_task` and have it read `herd.predation?.disposalMethod` when no `method` argument is given, so `manage_predation action=dispose` genuinely selects the settled method.
2. In `chooseDisposalMethod` (`src/farmbench/engine/predation.ts:303`), either post the method's price immediately and record a `dispose` care task, or remove its `costCents: 0` claim and rename it `set_disposal_preference` so it is honest about being a preference, not a disposal.
3. Persist the settled method on herd state from `husbandry_task dispose` (`src/farmbench/tools/registry/animal-care.ts:325-418`) so status, risk, and settlement all read one field.
4. Recalibrate `predationRisk` at `src/farmbench/engine/predation.ts:244`: composting should not increase kill probability 1.1x; if a hygiene trade-off is wanted, model it as a small *reduction* tied to the recorded bedding task.
5. Report the true total (spec + method) in the `husbandry_task dispose` `data.costCents` at `src/farmbench/tools/registry/animal-care.ts:448`.
6. Align the compost gate: either make `manage_predation action=dispose method=compost` check the same fresh-pile condition, or let `husbandry_task` honor a bedding task recorded by `manage_predation action=hygiene` (which already calls `recordCareTask` for `bedding`/`clean` at `src/farmbench/tools/registry/predation.ts:343-344`).
