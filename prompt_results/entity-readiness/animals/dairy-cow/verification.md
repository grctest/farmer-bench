# Verification - dairy cow

## What was verified and how

- **Mode:** source-first audit of the current working tree. No code, test, catalog, config or `lat.md/` file was modified.
- **Docs read:** the non-test Markdown under `lat.md/` (architecture, simulation, state model/seams, catalog/catalog-domains/catalog-loaders, tools/tool-catalog/tool-domains/tool-plumbing, livestock, livestock-systems, nutrient-herd-detail, compliance-trade, weather, scheduler, machinery-labor, marketing-channels, events-markets, finance, finance-night, information-programs, land-water, design-decisions, engine-support, error-model, glossary, enterprise-economics, scoring, invariants, plus the surrounding pages) and root `README.md`/`CHANGELOG.md`.
- **Code read/traced:** `catalog/animals.ts`, `catalog/data/animals/animals.json`, `catalog/data/genetics/genetics.json`, `catalog/data/products/livestock.json`, `catalog/schemas.ts` (`ANIMAL_IDS`), `engine/dairy-operations.ts` (full), `engine/calibrated-livestock.ts` (full), `engine/livestock-ration.ts` (dairy/ration/heat sections), `engine/livestock-growth.ts` (curves), `engine/livestock-breeding.ts` (windows, dry-off, gestation), `engine/livestock-genetics.ts` (dairy peak), `engine/livestock-tick.ts` (dairy/mastitis/tank/yield/persist), `engine/livestock-tick-helpers.ts` (product units), `engine/livestock-husbandry.ts` (ration, treatment rules), `engine/livestock-health.ts` (withdrawal chain), `engine/livestock-disease.ts`, `engine/livestock-reportable.ts` (HPAI hold), `engine/livestock-sale-gate.ts`, `engine/livestock-welfare.ts`, `engine/livestock-cohorts.ts` (cull), `engine/manure-application.ts`, `engine/housing.ts`, `engine/care.ts`, `engine/state/invariants-livestock.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts` (collect/milk), `tools/livestock/registry-livestock-sales.ts` (buy/milk sale/gates), `tools/livestock/registry-livestock-husbandry.ts` (breed/dry-off/treat), `tools/registry/animal-care.ts` (`manage_dairy`).
- **Not run:** `bun test`, the full check chain, `tsc`, golden/reference regeneration, or any live model provider. No dispatcher probe was run; no operator authorization for one was present in this environment.
- **Shared instructions:** `/tmp/opencode/plan-prompt-instructions.md` did not exist in this environment. The assigned prompt file (`prompts/plan-prompt/animals-07-dairy-cow.md`) contains the complete instructions and was followed directly.

## Evidence classes used

- **source-verified:** read directly from current source/data in this tree (all findings D-F1..D-F13 and the positive claims in the stage docs).
- **committed-artifact / historical:** the prompt's "current implementation notes" and prior findings (DC-01, DC-02, resolved HPAI/heat-conception/`recordWelfareReputation` items) were treated as hints only; each was re-checked where source allowed. Prior report files in this directory were refreshed, not trusted.
- **runtime-probed:** none. No claim in this package is runtime-probed.
- **none:** stage-12 economic/repeatability claims are explicitly unverified.

## Arithmetic checks performed

- Wood curve: `b=0.2`, `c=0.0035` => peak day 57.14; at a 92.5 lb peak the day-305 yield is ~54.3 lb/day and the 305-day total is ~23,453 lb (numeric integration), against the RHA band 24,500-26,500.
- Milk price: 42¢/lb = $42/cwt vs the Class III midpoint ~18.5¢/lb ($18.50/cwt).
- SCC conversion: herd SCC is in thousands/mL, and `sccPriceAdjustmentCentsPerCwt` is fed `scc * 1000`.
- Tank conversion: 2,000 L x 1.03 kg/L x 2.20462 = ~4,541 lb.

## Persona record

- Seed `3` (documented reference seed), ruleset `realism_v1`, canonical opening (`standard`), 365-day horizon, individual livestock detail. Used only for the source arithmetic above; no run was executed.

## How to re-probe (not done here)

- Positive/negative probes per finding are listed in `findings-and-fixes.md` under each `Regression:` line.
- A minimal fixed-seed dispatcher probe (buy 6 dairy cows, bind parlor/tank, feed a complete TMR, collect and sell milk, advance a day) would require explicit operator authorization; without it, runtime behavior stays **not re-probed**.

## Verdict basis

- **Technical support:** many dairy paths are fully wired (identity/caps, ration, growth table, tank gates, SCC/component settlement, HPAI hold, shared sale gate), but several authorities disagree (dry-off, SCC limit, withdrawal units, milk base price) and two advertised reads do not consume the state they claim (welfare tank read, heat-intake levers).
- **Economic viability:** not established; no run, and the milk price base is inconsistent with the calibrated Class III, so source-only profit arithmetic is not trustworthy.
- **Overall:** Partially functional.
