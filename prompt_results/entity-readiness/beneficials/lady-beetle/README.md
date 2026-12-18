# Lady beetle (`lady_beetle`) - entity readiness audit

- Prompt: `prompts/plan-prompt/beneficial-01-lady-beetle.md`
- Audited tree: `/workspace/farmer-bench` (no git repo metadata in this workspace; source read directly).
- Evidence basis: **source-first audit only**. No test, no check chain and no live provider was run. Nothing in this report is **runtime-probed**.

## Persona record (fixed configuration reasoned about, not executed)

| Setting | Value | Basis |
|---|---|---|
| Seed | `'1'` | The scripted golden/reference seed (`src/farmbench/runner/scripted.ts`, `src/farmbench/validity/baselines.ts`). |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` (`rulesetId: 'realism_v1'`). |
| Opening scenario | canonical `standard` opening: one 40-acre leased field `F-001` (two opening zones + gridRef), 10,000,000¢ cash, no crop stand | `src/farmbench/engine/scenario.ts#buildStartingState`; `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`; `STARTING_CASH_CENTS = 10_000_000`. |
| Horizon | 365 days, 4 phases/day, 1,460 ticks, yearIndex 0 | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`. |
| Entity | `lady_beetle`: Lady beetles, efficacy 0.35, 1,800¢/acre, 30-day persistence, targets `soybean_aphid` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`. |

Because no runtime probe is authorized, the seed/ruleset/opening/horizon are recorded so any later probe is reproducible; they do not make this report a run result.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the entity is wired end to end - one registry entry (`release_beneficials`), a priced engine handler, a settlement seam (`agronomy.ts#fieldPestSuppression` -> `beneficials.ts#cropRelevantBeneficialSuppression` -> `agronomy.ts#fieldPestQuality`), persisted field records guarded by `assertStateInvariants`, observation and expiry alerts. It is not fully functional: the consumed input lot is left as a zero-quantity, fully-valued record that blocks later releases and overstates NAV (BEN-H1), and the suppression/provisional disclosures an agent sees do not match settlement (BEN-M1, BEN-M2).
- **Economic viability:** **not established**. Source-derived arithmetic puts the harvested-quality channel of one 30-day release below its 1,800¢/acre fee at the soybean catalog ceiling; only the `growthSufficiency` min-gate could repay it, and that needs a fixed-seed counterfactual (BEN-M4, stage 8).

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | [stage-01-identity-profile.md](./stage-01-identity-profile.md) | Pass |
| 2 | [stage-02-release-action-cost.md](./stage-02-release-action-cost.md) | Partial |
| 3 | [stage-03-suppression-seam.md](./stage-03-suppression-seam.md) | Pass (path live; disclosure drift) |
| 4 | [stage-04-pest-interaction.md](./stage-04-pest-interaction.md) | Not re-probed (source-verified structure only) |
| 5 | [stage-05-expiry-repeatability.md](./stage-05-expiry-repeatability.md) | Partial |
| 6 | [stage-06-observation-alerts.md](./stage-06-observation-alerts.md) | Partial |
| 7 | [stage-07-failure-modes.md](./stage-07-failure-modes.md) | Partial |
| 8 | [stage-08-profit-invariants.md](./stage-08-profit-invariants.md) | Not verifiable (economic bound source-derived) |

- Findings: [findings-and-fixes.md](./findings-and-fixes.md) - 1 High, 4 Medium, 6 Low, 0 Critical.
- Method and limits: [verification.md](./verification.md).

## Evidence classes

- **source-verified** - read directly from current source/docs in this tree.
- **committed-artifact** - a checked-in artifact (none used here beyond the source tree itself).
- **runtime-probed** - none.
- **historical** - prior report ids (BEN-L1/BEN-L3/BEN-L4) retained for continuity.
