# Findings and fixes — honey farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only).

## HNY-01 — High — apiary-only economics unproven

**Finding (source-verified + committed-artifact).** No fixed-seed apiary-only margin is published; the reference is a mixed crop-and-layer artifact unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 apiary-only driver with two harvest/sale cycles and a positive NAV assertion.

**Regression scenarios.** Positive: two cycles end with balanced ledger and positive NAV. Negative: withdrawal-held honey produces zero cash at every channel.

## HNY-02 — Medium — advisory extraction easily confused with lot-minting harvest

**Finding (source-verified).** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` accepts `quantityKg`, books labour and reduces colony honey but mints no inventory lot; only `harvestApiaryHoney` (`registry-apiary-harvest.ts:62,256`) mints `honey_extracted`. Neither the extraction result nor `manage_bees status` states this distinction or the Evening harvest phase.

**Fix.** Add `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'` to extraction results, and `harvestPhase: 'evening'` to `get_apiary_quality`.

**Regression scenarios.** Positive: extraction reduces colony honey with no inventory change. Negative: morning harvest returns `PHASE_LOCKED` with the evening hint.

## HNY-03 — Low — grade/standing lack dedicated apiary status aliases

**Finding (source-verified).** `manageBeesGrade`/`manageBeesStanding` (`registry-livestock-bees-actions.ts`) derive from lot/buyer state; caller overrides are now ignored **and echoed** via `ignoredArgs` (`registry-apiary-harvest.ts:385`, `registry-livestock-bees-actions.ts:245,709,1254`), which closes half the stale finding. There is still no dedicated `get_honey_grade`/`get_buyer_standing` tool in the apiary surface, so discovery depends on `manage_bees`/`get_apiary_quality`.

**Fix.** Add `gradeSource: 'state'`, `ignoredArgs` and `standingAdjustedQuoteCents` to grade/standing results and surface them in `get_apiary_quality`.

**Regression scenarios.** Positive: caller grade is ignored and result shows state grade. Negative: a suspended buyer is blocked before a quote (`BUYER_SUSPENDED`).

## Verified working (no finding; source-verified)
- Exactly one `manage_bees` registration (`tools/livestock/apiary.ts:41`); `beesToolEntries` only adds the treatment guard.
- `deriveSplitReady`, `deriveWinterRisk`, `effectiveHives`, `requiredHivesPerAcre`, `resolveHoneyOversupply`, `pollinationFactor` have live observation/settlement callers.
- Calibrated Varroa/winter/bloom economics from `calibrated-livestock.ts`.
- Evening harvest mints an integer-lb lot with withdrawal/capacity/contract checks (`registry-apiary-harvest.ts:62,256`).
- Every consulted sale outlet calls `apiarySaleBlocked`/`honeyTradeBlocked` (`markets.ts:727`, `market-channels.ts:731`, `community.ts:336`, `registry-livestock-sales.ts:419`).
- Unique colony/lot/contract ids and `assertApiaryContracts` invariant.

## Now-fixed / resolved since prior audit
- **HNY-04 resolved:** `tools/livestock/registry-livestock-bees.ts:87` publishes `choreCapacityBound` and `:173` publishes `maxColonies`; the stale "capacity and colony ceiling not projected" finding is closed.
- **HNY-05 resolved:** `tools/livestock/registry-apiary-contracts.ts#inspect_contracts` (`:227–232`) returns raw contracts including `settlementKind` (`engine/bees.ts:304,1525,1556`), closing the "pollination settlement kind hidden" finding.
- **HNY-03 partial:** caller overrides are now echoed in `ignoredArgs`; only the dedicated status alias remains.

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
