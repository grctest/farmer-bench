# Prompt: The full-lactation dairy-year farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-month lifecycle campaign: a dairy herd goes through calving, a full lactation, milking every day, SCC/mastitis management, feed and heat stress, a cull decision and a replacement, across a year**. The purpose is to find out whether the whole dairy production cycle works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Dairy and processing` — daily milk, parlor/tank operation, cooling, SCC and milk sale.
- `lat.md/livestock-systems.md#Nutrition and growth` — ration, feed intake and lactation.
- `lat.md/livestock-systems.md#Preventive herd health` and `#Disease and health` — mastitis, vaccination and withdrawal.
- `lat.md/livestock-systems.md#Thermal indices` — heat stress on lactating cows.
- `lat.md/finance.md#Ledger` and `lat.md/finance-night.md#Night and work-order wiring` — daily care, feed and milk cash settling.
- `lat.md/marketing-channels.md` — milk grade and buyer settlement.

From these documents first, understand the daily obligations of a dairy cow and the consequences of missing a milking or letting SCC/heat climb.

## 2. Adopt the persona

Adopt the perspective of an AI agent running a small dairy herd across a full year. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Calve a cow, milk twice daily, manage feed and water, watch SCC and mastitis, handle heat, monitor the bulk tank, and decide when to cull and replace. Record the daily labour load and the monthly milk/quality results.

## 3. Trace the multi-month operational loop

Walk each stage across the year and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — does `get_herd_status` / dairy status expose lactation day, milk yield, SCC, tank temperature, feed days and next care tool?
2. **Calving and fresh cow** — does calving set the lactation clock and create the fresh-cow risks and colostrum/calf obligations?
3. **Daily milking** — does the morning/evening milking (or twice-daily cycle) collect milk into the bulk tank with a real capacity and cooling constraint?
4. **Feed and ration** — does the TMR ratio/intake change milk yield, body condition and feed cost, and does a missed feed show up in yield?
5. **Milk quality** — do SCC and mastitis build from missed milking, bedding or infection, and does the quality grade affect the milk price?
6. **Withdrawal and treatment** — does treating mastitis require a vet/withdrawal window and does milk dump/withholding actually block the tank?
7. **Heat and cold** — does a heat event reduce intake/yield or raise SCC, and do shading/ventilation measures change that?
8. **Tank and pickup** — does the bulk tank fill/cool within capacity, and does pickup/sale settle against the recorded volume and grade?
9. **Cull and replacement** — does a low-producing/sick cow get a cull decision and a replacement, with a real value/cash effect?
10. **Evidence** — does a fixed-seed year produce a monthly milk/SCC/feed trail, or is the dairy loop cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the dairy pipeline is wired from cow state to milk sale. Specifically verify:

- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#missedMilkingFactor`, `#tankCoolingOk`, `#nextTankTempC`, `#milkGrade`, `#milkSpoilageShare`, `#mastitisSccUplift`, `#mastitisRiskFromMissedMilking`, `#shouldDryOff`
- `src/farmbench/engine/livestock-ration.ts` or `livestock-nutrition.ts` — TMR/feed intake effect on milk
- `src/farmbench/engine/livestock-breeding.ts` — calving, dry-off and replacement
- `src/farmbench/engine/livestock-welfare.ts` / `livestock-husbandry.ts` — bedding, heat/cold, care
- `src/farmbench/tools/registry/livestock` / `src/farmbench/engine/animal-enterprises.ts` — milking and collection handler path
- Confirm daily milk posting, tank cooling and milk sale all read the same persisted state.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the dairy cow's production and milking cycle. Do not audit unrelated herd species beyond the shared feed/health mechanics they use. Do not weaken a milk-quality or withdrawal gate; report the gap instead. Expected rejections (withdrawal, no feed) are successful outcomes; a silent yield gain or ignored dump is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/full-lactation-dairy-year/` under `prompt_results/`. Within it create markdown documents mapping each month/stage of the lactation year, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-month notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed dairy-year exercise showing the observed result.
