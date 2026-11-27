# Findings and fixes — honey farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

## HNY-01 — High — apiary-only economics unverified

**Finding (source-verified).** No fixed-seed apiary-only margin is published; the published reference is a mixed crop-and-layer artifact. No dispatcher probe was run.

**Fix.** Add a seed-1 apiary-only driver with two harvest/sale cycles and a positive NAV assertion.

**Regression scenarios.** Positive: two cycles end with balanced ledger and positive NAV. Negative: withdrawal-held honey produces zero cash at every channel.

## HNY-02 — Medium — advisory extraction easily confused with lot-minting harvest

**Finding (source-verified).** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` accepts `quantityKg`, books labour and reduces colony honey but mints no inventory lot; only `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`) mints `honey_extracted`. Neither the extraction result nor `manage_bees status` states this distinction.

**Fix.** Add `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'` to extraction results, and `harvestPhase: 'evening'` to `get_apiary_quality`.

**Regression scenarios.** Positive: extraction reduces colony honey with no inventory change. Negative: morning harvest returns `PHASE_LOCKED` with the evening hint.

## HNY-03 — Medium — grade/standing are state-derived but lack public status aliases

**Finding (source-verified).** `manageBeesGrade`/`manageBeesStanding` (`registry-livestock-bees-actions.ts`) derive from lot/buyer state; caller overrides are ignored but not consistently echoed, and there is no dedicated `get_honey_grade`/`get_buyer_standing` tool in the apiary surface.

**Fix.** Add `gradeSource: 'state'`, `ignoredArgs` and `standingAdjustedQuoteCents` to grade/standing results and surface them in `get_apiary_quality`.

**Regression scenarios.** Positive: caller grade is ignored and result shows state grade. Negative: a suspended buyer is blocked before a quote (`BUYER_SUSPENDED`).

## HNY-04 — Medium — apiary capacity and colony ceiling not projected

**Finding (source-verified).** `APIARY_CHORE_PHASE_CAP = 8` (`lat.md/tool-plumbing.md:31`) and catalog `max_colonies` for `establish` are enforced but not published in `get_apiary_quality`; an agent can hit either ceiling without warning.

**Fix.** Publish `coloniesUsed`, `maxColonies`, `choreCount` and `choreCapacityBound` in apiary quality/status.

**Regression scenarios.** Positive: status shows remaining colony slots. Negative: a ninth chore returns `CHORE_CAP_REACHED` with next-phase guidance.

## HNY-05 — Low — pollination settlement kind hidden

**Finding (source-verified).** No-delivery pollination contracts settle a booking fee with `settlementKind` (`lat.md/remediation-state.md`), but `inspect_contracts` does not display it.

**Fix.** Add `settlementKind`, `reservedColonyIds` and `expectedHoneyOpportunityCost` to contract rows.

**Regression scenarios.** Positive: a contract with no hives shows `booking fee` settlement. Negative: a delivered contract shows revenue settlement.

## Verified working (no finding)

- Exactly one `manage_bees` registration (`tools/livestock/apiary.ts:41`); `beesToolEntries` only adds the treatment guard.
- `deriveSplitReady`, `deriveWinterRisk`, `effectiveHives`, `requiredHivesPerAcre`, `resolveHoneyOversupply`, `pollinationFactor` have live observation/settlement callers (`engine/bees.ts`, `observability.ts:670`, `crop-completion.ts:2129`).
- Calibrated Varroa/winter/bloom economics from `calibrated-livestock.ts`.
- Evening harvest mints an integer-lb lot with withdrawal/capacity/contract checks (`registry-apiary-harvest.ts:62,256`).
- Every consulted sale outlet calls `apiarySaleBlocked`/`honeyTradeBlocked` (`markets.ts:727`, `market-channels.ts:731`, `community.ts:336`, `registry-livestock-sales.ts:419`).
- Unique colony/lot/contract ids and `assertApiaryContracts` invariant.

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
