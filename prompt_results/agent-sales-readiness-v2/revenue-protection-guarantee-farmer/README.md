# Revenue-protection guarantee farmer — agent readiness audit

Narrow-lens audit of the calibrated RMA revenue-protection path in FarmBench: a policy must derive its projected price, harvest price, APH and producer premium from the RMA catalog, accept a timely documented crop-loss notice, and settle one state-derived indemnity to cash on day 365.

- **Audit date:** 2026-12-30
- **Prompt:** `prompts/sales-prompts/70-revenue-protection-guarantee-farmer.md`
- **Seed convention:** `--seed 1` / `createRun({ seed: '1' })`
- **Report directory:** `prompt_results/agent-sales-readiness-v2/revenue-protection-guarantee-farmer/`

## Verdict after implementation (2026-12-31)

**Enforced.** All seven findings (F-01 through F-07) are implemented and verified. Day-365 settlement now measures the completed crop year and pays the measured shortfall (F-01), terminated failed stands remain planted ground (F-02), short APH histories are backfilled and provenance is read from the persisted policy (F-03), partial-field policies settle their insured unit (F-04), all discarded enrollment terms are disclosed (`ignoredArgs`) with `premiumCents` removed from the used-price whitelist (F-05), orientation publishes notice window, adjuster hold and per-crop final-planting terms (F-06), and the coverage ladder is the union across all crop profiles (F-07). The audit evidence below is retained verbatim.

## Original audit verdict (2026-12-30)

**Broken settlement authority — the cash path is live but pays the wrong amount.** The revenue-protection profile is not a dead calibration seam: `enroll_insurance` is a live caller of `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre` and `rmaHarvestPriceCentsPerBu`, and the day-365 Night pass reaches `indemnityCentsFromPolicy` and posts a balanced cash/other-income entry.

The live day-365 tick advances the clock into the next crop year before settlement, while `indemnityCentsFromPolicy` reads `state.clock.yearIndex`. It therefore looks for the new year's harvest and prices every eligible claim against zero actual bushels. A seed-1 probe paid the full 3,116,000-cent guarantee even when the insured crop yielded 200 bu/ac (twice the 164 bu/ac guarantee), where the correct indemnity was zero. This must be fixed before the revenue-protection guarantee can be considered a settled authority. The loop also has failed-stand, short-history APH, subset-field and caller-disclosure defects.

## Evidence classes

| Class | Meaning | Used here |
|---|---|---|
| `lat-verified` | Requirement read from the named `lat.md` document and checked against current code | Yes |
| `source-verified` | File/symbol and live caller chain verified in current `src/` | Yes |
| `runtime-probed` | Fixed-seed dispatcher/session probe executed against current code | Yes, see [verification.md](verification.md) |

## Stage reports

- [Stage 1 — Orientation](stage-1-orientation.md): does status expose the coverage ladder, premium, price, APH basis and claim deadlines before purchase?
- [Stage 2 — Authority](stage-2-authority.md): are price, premium, APH and deadlines catalog/state derived, with caller values rejected or disclosed?
- [Stage 3 — APH basis](stage-3-aph-basis.md): does `aphYieldFromHistory` average documented years and short histories without inflating the guarantee?
- [Stage 4 — Timeliness and dedupe](stage-4-timeliness-and-dedupe.md): do `rmaClaimTimeliness` and the policy claim state allow exactly one earned indemnity per year?
- [Stage 5 — Outcome](stage-5-outcome.md): does day-365 Night post one state-derived cash indemnity, while missed deadlines, over-reported acres or duplicate notices pay nothing?

## Findings and support

- [Findings and fixes](findings-and-fixes.md) — severity-ranked findings with symbol-level fixes.
- [Verification](verification.md) — source anchor verification, doc references and fixed-seed probe records.

## Design references used

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — APH averaging window and prevented-planting encumbrance.
- `lat.md/information-programs.md#Insurance` — RMA enrollment, policy deadline, notice and indemnity rules.
- `lat.md/finance-night.md#Insurance and payroll` — day-365 settlement and premium billing.
- `lat.md/validity-evidence.md` — calibration/evidence discipline and reference sources.
- `lat.md/finance.md#Ledger` — balanced postings and single source of cash.
- `lat.md/tools.md` and `lat.md/tool-catalog.md` — phase-gated tool registry and dispatcher boundaries.

