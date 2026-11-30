# Integrated two-enterprise farmer (cross-domain seams) — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Pollination settlement is live; the forage head-day budget is advisory rather than enforced. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Both chosen domains coexist, advance in canonical order, share capacity and settle separate lots. One verified defect: **F19-02 (Medium)** the forage head-day budget is advisory — written by `setForageBudget` and read by alerts/observations, but never enforced by the `manage_livestock action=feed` path.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day two-enterprise run was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Exactly two linked enterprises (cattle+crop forage, or bees+crop pollination), narrowed to cross-domain seams. No third enterprise or deep managerial layer; household/succession out of scope.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Shared input | Fully functional by source | [stage-2-shared-input.md](stage-2-shared-input.md) |
| 3 | Partner enterprise work | Fully functional by source | [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) |
| 4 | Return flow | Fully functional by source | [stage-4-return-flow.md](stage-4-return-flow.md) |
| 5 | Work-order interaction | Fully functional by source | [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) |
| 6 | Sales | Partially functional | [stage-6-sales.md](stage-6-sales.md) |
| 7 | Profit, invariants and repeatability | Not verifiable | [stage-7-profit-invariants-and-repeatability.md](stage-7-profit-invariants-and-repeatability.md) |

## Top open issue

1. **F19-02 (Medium)** — `setForageBudget` (`forage.ts:1067`) and `forageAlerts` (1126-1183) expose a head-day budget, but the feed care path never checks it; an agent can feed beyond the budget with no rejection or warning, so the cross-domain forage constraint is advisory rather than effective. **source-verified.**

## Now-fixed / re-verified items

- F19-01 (pollination settlement at harvest) — **re-verified fixed**, now owned by `crop-completion-harvest.ts:1004-1047` (moved from `crop-completion.ts` in the current tree); `harvestPollination` multiplies `settledValueFactor`. **source-verified.**
- No previously-open integrated finding was resolved by commits after the prior audit; F19-02 remains open. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F19-02 Medium. F19-01 resolved at its current owner; no other integrated finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
