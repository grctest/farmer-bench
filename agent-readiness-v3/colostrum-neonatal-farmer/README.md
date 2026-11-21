# Colostrum-and-Neonatal Farmer — Scenario-Readiness Audit (v3)

## Scope

This audit asks one narrow question: does FarmBench's **neonatal tech tree** — colostrum inside the window, mineral balancing, copper safety, dystocia cover, and survival accounting — work end-to-end through the public tool surface over one fixed-seed (seed `1`) 365-day season? The persona wins by getting calves and lambs born and weaned alive; it does not select matings, formulate grower rations, or run a market strategy. Home life and succession are out of scope.

This is a **fresh re-analysis**. There is no v1/v2 folder for this prompt. Findings were derived from the current source tree and seed-1 dispatcher probes; the related `agent-readiness-v2/cow-farmer` and `agent-readiness-v2/small-ruminant-sheep-lamb-farmer` audits were skimmed for reference only (not copied).

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `livestock-systems`, `livestock`, `nutrient-herd-detail`, `compliance-trade`, `tool-domains`, and `tool-catalog`.
2. Probed with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher, no model provider). Tools exercised: `buy_livestock`, `order_input`, `manage_livestock` (`give_colostrum`, `set_mineral_deficiencies`, `supplement_minerals`, `inspect`), `get_herd_status`, `get_observation`, `sell_product`, `end_phase`/`end_day`/`advance_one_day`, plus `snapshot` for NAV. 401 tools registered.
3. Traced all seven stages in section 3 for exposure, reachability, and real state mutation/settlement.
4. Verified every claim against the named source files and their live callers (`livestock-nutrition.ts`, `livestock-tick.ts`, `livestock-breeding.ts`, `livestock-husbandry.ts`, `livestock-health.ts`, `livestock-reserves.ts`, `observe.ts`, and the livestock tool registries).

## Fresh bottom line

**What works now (verified with seed 1):**

- Births happen in-year. A bought bred ewe herd (`daysBred: 146`) calved at the first Night; `advanceHerdGestation`/`advanceGestation` advanced gestation and added head (`src/farmbench/engine/livestock-breeding.ts:229-268`, `src/farmbench/engine/livestock-tick.ts:338`). The v2 "no births / colostrum dead end" is FIXED.
- The colostrum reserve is now populated at birth — `recordHerdBirth(..., birthGain × COLOSTRUM_LITRES_PER_CALF)` (`src/farmbench/engine/livestock-tick.ts:994-998`). Probe: reserve 4 L after a 2-lamb drop. The v2 F3 dead end is FIXED.
- `give_colostrum` is exposed (`manage_livestock` actions `colostrum`/`give_colostrum`/`feed_colostrum`), reachable, mutates herd state (reserve down, `calvesFed`/`calvesMissed` up), and enforces the window: in-window call fed 2 of 4 requested calves; a call 4 days later returned `VALIDATION_ERROR: no birth inside the colostrum window` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:713-767`, `src/farmbench/engine/livestock-nutrition.ts:327-391`).
- Mineral correction is real: `set_mineral_deficiencies` sets flags, `order_input` lands a priced `mineral-mix`/`sheep-mineral` lot, `supplement_minerals` consumes inventory, clears flags and posts a chain-audit record; `mineralBalancingDose` clears the oldest real flag at Night when the reserve covers ≥2× daily need. Probe confirmed all three (`src/farmbench/tools/livestock/registry-livestock-followups.ts:471-651`, `src/farmbench/engine/livestock-nutrition.ts:100-132,225-242`).
- Copper safety is genuinely committable and settled. Sheep dosed 20 kg `mineral-mix` returned `COPPER_TOXICITY`, severity 1.0, 3 head dead, health 82→54.5, a $162.50 vet posting, and a 112-tick (28-day) withdrawal treatment; sheep-mineral dosed clean (`src/farmbench/engine/livestock-nutrition.ts:420-491,536-642`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:541-626`). Sale/collect paths enforce `WITHDRAWAL_BLOCKED` (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`).

**What breaks now:**

- **Colostrum has no survival effect.** `calvesFed`/`calvesMissed` are written but never read by `dailyMortality`, `mortalityCheck`, or any weaning/NAV path. Fed vs missed runs end with identical head counts. The strategy's headline edge is cosmetic. (CN-01, CN-02 — Critical.)
- **Assisted births create zero colostrum reserve.** `assist_birth` calls `recordHerdBirth` without the reserve argument, so the one calving the neonatal agent can actively cover leaves nothing to feed. (CN-03 — High.)
- **Dystocia risk is unreachable for this persona.** Risk requires `sireBirthWeightKg` supplied at `breed` (mate selection); a bought-bred herd has none, so `dystociaAtCalving` always returns the calm path, and observation carries no dystocia alert. (CN-04 — High.)
- **Deficiency flags are caller-invented** and never derived from herd/feed truth; no deficiency alert reaches observation. (CN-05 — High.)
- **The 1-day colostrum window can close silently.** No post-birth window alert exists; the agent must call `get_herd_status` unprompted. (CN-06 — High.)
- **Colostrum is free** (no ledger posting), and there is no weaned-head economy or profitability floor; seed-1 noop NAV falls 26,586,000 → 22,090,360 cents (−$44,956) and neonatal discipline does not change it. (CN-07, CN-11 — Medium.)

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| CN-01 | Critical | NEW | Colostrum fed/missed never enters mortality or survival; birth window is cosmetic. |
| CN-02 | Critical | NEW | No neonate-specific mortality or weaned-head accounting; no weaned-head economics. |
| CN-03 | High | NEW | `assist_birth` calls `recordHerdBirth` with no reserve → zero colostrum after assisted calving. |
| CN-04 | High | NEW | Dystocia risk needs caller-supplied sire weight (mate selection); no observation alert; unreachable for persona. |
| CN-05 | High | NEW | Mineral deficiencies are caller-supplied labels, not diagnosed; no observation alert. |
| CN-06 | High | NEW | No post-birth colostrum-window alert; 1-day window can close unnoticed. |
| CN-07 | Medium | NEW | Colostrum administration posts no cost despite the prompt's "its cost". |
| CN-08 | Medium | NEW | Newborn count not exposed; `calves` argument is guesswork from `reserveL`. |
| CN-09 | Medium | NEW | Copper assessment is commit-then-report; constants provisional; no dedicated risk-read tool. |
| CN-10 | Medium | NEW | Withdrawal gating works but is undisclosed in observation. |
| CN-11 | Medium | NEW (by design) | No profitability floor; neonatal discipline does not move NAV; needs external economic data. |
| CN-12 | Low | NEW | Stillbirth still banks a colostrum reserve for the lost calf. |
| FX-01 | — | FIXED | Colostrum reserve populated at Night calving (v2 dead end closed). |
| FX-02 | — | FIXED | `giveColostrum` wired to a public tool and window-gated. |
| FX-03 | — | FIXED | Copper toxicity commits real deaths/health/vet bill/withdrawal (was flat refusal). |
| FX-04 | — | FIXED | Gestation advances at Night; births reachable in one year. |
| FX-05 | — | FIXED | `parturition` scheduled item consumed and surfaced in observation. |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Colostrum](stage-2-colostrum.md)
- [Stage 3 — Minerals](stage-3-minerals.md)
- [Stage 4 — Copper safety](stage-4-copper-safety.md)
- [Stage 5 — Dystocia](stage-5-dystocia.md)
- [Stage 6 — Survival accounting](stage-6-survival-accounting.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — the strategy's core edge is inert; neonatal care cannot change the outcome the benchmark scores.
- **High** — a headline capability is missing or decoupled from real state; the persona cannot execute its stated decision.
- **Medium** — the action works but is uneconomical, undisclosed, or leaves a narrower gap.
- **Low** — minor correctness/consistency defect with limited strategic impact.
- **FIXED** — a v2-era defect verified closed in current code; kept for continuity, not an open finding.
- **NEW** — surfaced by this fresh audit; no corresponding v1/v2 item.
