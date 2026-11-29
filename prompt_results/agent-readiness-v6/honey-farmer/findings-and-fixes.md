# Findings and fixes — honey farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each open finding was re-derived from current source.

## HNY-01 — High — apiary-only economics unproven (STILL OPEN)

**Finding (source-verified + committed-artifact).** No fixed-seed apiary-only margin is published; the reference is a mixed crop-and-layer artifact unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 apiary-only driver with two harvest/sale cycles and a positive NAV assertion.

**Regression scenarios.** Positive: two cycles end with balanced ledger and positive NAV. Negative: withdrawal-held honey produces zero cash at every channel.

## HNY-03 — Low — grade/standing lack dedicated apiary status aliases (STILL OPEN, partial)

**Finding (source-verified).** `manageBeesGrade`/`manageBeesStanding` (`registry-livestock-bees-actions.ts`) derive grade/standing from lot/buyer state; caller overrides are ignored and echoed via `ignoredArgs` (`registry-apiary-harvest.ts`, `registry-livestock-bees-actions.ts`), closing half the stale finding. There is still no dedicated `get_honey_grade`/`get_buyer_standing` tool in the apiary surface (grep found none), so discovery depends on `manage_bees`/`get_apiary_quality`.

**Fix.** Add `gradeSource: 'state'`, `ignoredArgs` and `standingAdjustedQuoteCents` to grade/standing results and surface them in `get_apiary_quality`.

**Regression scenarios.** Positive: caller grade is ignored and result shows state grade. Negative: a suspended buyer is blocked before a quote (`BUYER_SUSPENDED`).

## Verified working (no finding; source-verified)

- Exactly one `manage_bees` registration (`tools/livestock/apiary.ts:41`); `beesToolEntries` (`tools/livestock/bees.ts:19`) only adds the treatment guard.
- `deriveSplitReady:252`, `deriveWinterRisk:263`, `effectiveHives:672`, `requiredHivesPerAcre:539`, `resolveHoneyOversupply:399`, `pollinationFactor:579` have live observation/settlement callers.
- Calibrated Varroa/winter/bloom economics from `calibrated-livestock.ts`.
- Evening harvest mints an integer-lb `honey_extracted` lot with withdrawal/capacity/contract checks (`registry-apiary-harvest.ts:62`).
- Advisory extraction explicitly advertises `mintsLot: false` + harvest enabling tool (`registry-livestock-bees-actions.ts:1333,1386`, HNY-02 fix).
- Every sale outlet calls `apiarySaleBlocked`/`honeyTradeBlocked` (`food-safety.ts`; `markets.ts`, `market-channels.ts`, `community.ts`, `registry-livestock-sales.ts`).
- Unique colony/lot/contract ids and `assertApiaryContracts` (`state/invariants-livestock.ts`).
- Chore capacity/colony ceiling and contract settlement kind are projected (HNY-04/HNY-05 fixes).

## Now-fixed / resolved since prior audit

**HNY-02 resolved** — extraction results now carry `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'`; harvest is Evening-gated. **HNY-04 resolved** — `choreCapacityBound`/`maxColonies` published. **HNY-05 resolved** — `inspect_contracts` returns raw contracts with `settlementKind`. HNY-03 partial (alias only).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
