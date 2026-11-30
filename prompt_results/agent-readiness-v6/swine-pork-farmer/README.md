# Swine/pork farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Breeding, welfare, nutrition and sale gates are live; the published FCR helper has no caller. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (commit `265dcc16`, re-run at `b22a8a34`) is retained only as **historical** leads. Every claimed gap was re-verified by direct reads against current `src/`; no claimed gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Mostly functional. Acquisition, four-component ration feeding, growth-curve reading, breeding/colostrum/treatment, welfare, value-added curing and every pork sale outlet reach real handlers and one authoritative livestock sale gate. One verified defect: **F13-01 (Low)** — published FCR helper `feedForGainKg` has no live caller.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed 365-day feed-conversion margin to processor weight was measured; no dispatcher run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence labels used: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish dispatcher success.

## Scope

Hogs raised for pork, feed conversion and optional curing. Cattle, sheep, poultry, bees and crop-for-sale are out of scope except as feed supply. Farmer home life and succession are out of scope.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 0 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition and housing | Fully functional by source | [stage-2-acquisition-and-housing.md](stage-2-acquisition-and-housing.md) |
| 3 | Feeding and growth | Partially functional | [stage-3-feeding-and-growth.md](stage-3-feeding-and-growth.md) |
| 4 | Breeding and health | Fully functional by source | [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) |
| 5 | Welfare, housing and disposal | Fully functional by source | [stage-5-welfare-housing-and-disposal.md](stage-5-welfare-housing-and-disposal.md) |
| 6 | Sale and processing | Fully functional by source | [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issue

1. **F13-01 (Low)** — `feedForGainKg` is defined at `calibrated-livestock.ts:96` and re-exported by `livestock.ts:5`, but a repository-wide symbol search in current source finds no handler/tick caller. Live growth uses `weightAtAgeKg`/cohort math, so the advertised gain-to-feed figure never changes feed draw or settlement. **source-verified.**

## Now-fixed / re-verified items

- No previously-open swine finding was resolved by commits after the prior audit; F13-01 remains open. **source-verified.**
- Re-verified live-consumer path: `livestock.ts` routes drought via `droughtActiveForState`; this does not consume `feedForGainKg` and does not resolve F13-01. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F13-01 Low. No new closure; `droughtActiveForState` re-verified as a non-closure (still ignores `feedForGainKg`).

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
