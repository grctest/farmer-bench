# Findings and fixes — crop insurance policy

Re-derived from current source (2026-12-15 → 2026-12-17 `src/farmbench/**`). Prior report findings CI-A/CI-B/CI-C were re-verified against today's source, not merely inherited. No source, tests, catalogs, config or `lat.md/` were modified.

Severity key: **Critical** = core-loop blocker/state corruption/harness crash/money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Summary

| ID | Severity | Title |
|---|---|---|
| CI-C | High | Insurance adjuster is standing-neutral; no remembered default or standing-derived terms |
| CI-E | High | `insurance_maintained` covenant has no sale/payment-outlet gate; wrong-crop exclusion unreachable |
| CI-D | Medium | `enroll_insurance` cancel/renew rejected without an irrelevant `crop` argument |
| CI-A | Low | Indemnity acre basis exceeds planted acres by up to 5% |
| CI-B | Low | Planted-acre double count can inflate the indemnity |
| CI-F | Low | `get_insurance_status` misreports state-derived APH as a catalog constant |
| CI-G | Low | Caller deadline arguments declared but silently ignored |
| CI-H | Low | Premium billing has no insufficient-cash rejection |

---

## CI-C — High [source-verified; prompt caveat CI-04 historical] — standing-neutral insurance adjuster

- **Where:** `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` (`standingNeutral: true`); `src/farmbench/engine/reputation.ts#COUNTERPARTY` (no insurance/adjuster key); `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` fraud branch (posts fine, no `recordDefaultReputation`); `src/farmbench/tools/registry/observe.ts#get_insurance_status` (description "standing-neutral by design").
- **Why:** Stage 6 requires `COUNTERPARTY`, `reputationPriceMultiplier`/`reputationTermsMultiplier`/`reputationServiceFeeMultiplier` and `recordDefaultReputation` to change insurance terms from persisted standing and to remember a default. For this instrument none of that exists: premium/subsidy come only from `RMA_CROP_PROFILES`/`INSURANCE_RATES`, and a fraud fine leaves every score untouched. This is an explicit product decision, but it leaves the persona's reputation consequence unsupported and is flagged by the prompt as a high-priority caveat.
- **Exact fix:** Add a counterparty key (e.g. `insuranceAdjuster: 'insurance-adjuster'`) to `reputation.ts#COUNTERPARTY` and pre-seed it; in `enroll_insurance.invoke` apply `reputationTermsMultiplier(getReputationScore(state, COUNTERPARTY.insuranceAdjuster))` to the farmer-paid premium (or a service-fee line via `reputationServiceFeeMultiplier`), publishing the source and multiplier; in `insuranceSettlementNight`'s fraud branch call `recordDefaultReputation(state, COUNTERPARTY.insuranceAdjuster, fine)` once behind a completion key, and add an `assertStandingReloadRoundTrip`-style check. If the neutrality decision is to stand, change `standingNeutral` documentation and mark stage 6 not-applicable for this instrument.
- **Positive regression:** Enroll with adjuster standing 30 → farmer-paid premium is scaled by the published multiplier and the result names `reputationTermsMultiplier` as source; a later fraud finding lowers adjuster standing once and a repeat Night does not lower it again.
- **Negative regression:** A normal, timely, documented claim with no finding leaves adjuster standing unchanged; a caller-supplied `reputationScore`/`standing` argument is echoed in `ignoredArgs` and cannot move terms.

## CI-E — High [source-verified] — insurance-maintained covenant not enforced at sales

- **Where:** `src/farmbench/engine/lender.ts#covenantInputsFromState` (only caller of `cropPolicyActiveFor`), `#checkLenderCovenants` (calls it with no `cropId`), `#covenantResults` (`insurance_maintained` breach); `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` (wrong-crop exclusion); sale outlets `market-system.ts`, `marketing-contracts.ts`, `perennial-blocks.ts`, `tools/registry/structures.ts`, `tools/registry/diversification.ts#powerExportLienBlock`.
- **Why:** Design docs (`lat.md/finance.md`, `lat.md/information-programs.md#Insurance`) state that a lapsed, settled or wrong-crop policy cannot satisfy the insurance-maintained covenant "when a sale names the crop it is supposed to insure." In source, `cropPolicyActiveFor(state, cropId)` is never called with a crop id from a sale; `checkLenderCovenants` passes none, so the covenant degenerates to "any active policy exists". A wrong-crop or absent policy never blocks a sale; it only raises a day-306 waiver fee.
- **Exact fix:** Add a shared sale/payment gate (e.g. in `market-sale-paths.ts`, alongside `bushelOnlyLotBlock`) that resolves the lot's crop and calls `covenantInputsFromState(state, computeNav(state).total, crop)`; when `insuranceMaintained` is false and an operating line is active, return registered code `INSURANCE_NOT_MAINTAINED` with `enablingTool: 'enroll_insurance'` and no state change. Wire it into spot, elevator, direct and forward delivery paths; add the code to `tools/tool-codes.ts` and the enabling-tool map in `observe-alerts.ts`; or, if intentionally Night-only, delete the crop-specific claim from `cropPolicyActiveFor`'s docstring and both `lat.md` pages.
- **Positive regression:** With a loan and a corn lot, a lapsed/corn-less policy blocks `sell_spot` with `INSURANCE_NOT_MAINTAINED` + `enroll_insurance`; renewing a corn policy lets the same sale settle.
- **Negative regression:** A soybean policy does not satisfy a corn-lot sale; a no-loan farm is not blocked by this gate; a lot already released by `release_lien` still honors the lien decision independently.

## CI-D — Medium [source-verified] — cancel/renew require an unused `crop` argument

- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` (added through `withRequiredArgs` to the provider `allOf` and copied into `validationInputSchema` at lines ~876–903); `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` `enroll_insurance.invoke` cancel branch (~185) and renew branch (~239) never read `crop`.
- **Why:** The tool description says "Optional crop (default corn). Pass action=cancel with policyId..." but the boundary requires `crop` for every action. A documented cancel/renew call with only `policyId` is rejected with `VALIDATION_ERROR` at `/crop`; the agent must supply an irrelevant crop to cancel or renew — material friction and a hidden prerequisite that also blocks the only second-year restore path (stage 9).
- **Exact fix:** Remove `enroll_insurance: [['crop']]` from `REQUIRED_TOOL_ARGS`; add a conditional rule to `CONDITIONAL_REQUIRED_TOOL_ARGS`, e.g. `enroll_insurance: [{ actions: ['cancel','renew'], groups: [['policyId','policy_id']] }]`, so the `crop` requirement applies only to the default enrollment action (or is simply dropped, since the handler defaults to corn). Keep `crop` in `TOOL_ARG_KEYS_BY_NAME`/validation keys so enrollment can still name a crop.
- **Positive regression:** `enroll_insurance {action:'cancel', policyId:'POL-1'}` returns `{status:'cancelled', refundCents:0}`; `enroll_insurance {action:'renew', policyId:'POL-1'}` on day ≤ 74 returns `coverageYearIndex` and `coverageStartDay`.
- **Negative regression:** `enroll_insurance {action:'cancel'}` with no `policyId` fails at `/policyId`; `enroll_insurance {crop:'soybean'}` enrollment still succeeds and a `crop` value cannot change a cancel/renew outcome.

## CI-A — Low [source-verified; prior report finding] — indemnity on unplanted acres within 5%

- **Where:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (`policy.insuredAcres > plantedAcres * 1.05` fraud test); `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (passes `policy.insuredAcres` to `indemnityCents`).
- **Why:** At 1.049× planted acres no fraud is recorded, yet the indemnity is multiplied by insured acres, so the farm collects on acres it never planted.
- **Exact fix:** In `indemnityCentsFromPolicy`, use `Math.min(policy.insuredAcres, plantedAcres)` as the acre basis (or make the fraud test exact: `policy.insuredAcres > plantedAcres`). Keep the fraud notice/fine for material over-insurance.
- **Positive regression:** insured 100, planted 100, shortfall 40 bu/acre at 475¢ → indemnity on exactly 100 acres.
- **Negative regression:** insured 104, planted 100 → no payment on the extra 4 acres (either reduced basis or fraud denial), never 104-acre indemnity.

## CI-B — Low [source-verified; prior report finding] — planted-acre double count

- **Where:** `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` (harvestLog acres loop plus `field.cropStand` acres loop) and `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (same two loops for the fraud comparison).
- **Why:** A partially harvested field with a surviving stand of the same crop/year contributes its acres twice, lowering `actualBuPerAcre` and raising the indemnity.
- **Exact fix:** Extract one shared `plantedAcresForCrop(state, cropId, yearIndex)` helper that counts each field once — prefer harvest-log acres when a harvest entry exists for that field/crop/year, otherwise the stand's acres — and call it from both sites (and from `preventedPlantingAcresBlock` where relevant).
- **Positive regression:** A fully harvested 100-acre field gives plantedAcres = 100 and actual bu/acre = harvested bu / 100.
- **Negative regression:** A 100-acre field with a 40-acre harvest-log entry and a 60-acre surviving stand gives 100, not 160.

## CI-F — Low [source-verified] — `get_insurance_status` reports stale APH provenance

- **Where:** `src/farmbench/tools/registry/observe.ts#get_insurance_status` `coverageBasis` block (`aphHistory: []`, `aphSource:'rma_profile'`, note "no multi-year production history is modeled").
- **Why:** `enroll_insurance` derives APH from `harvestYieldsBefore` when ≥4 years exist and stamps `aphHistoryYears`; the status read never reflects this, so an agent cannot tell the price basis is state-derived.
- **Exact fix:** Populate `aphHistory` from the policy's `aphHistoryYears`/`harvestYieldsBefore(state, cropId, yearIndex)` and set `aphSource` to `'state_history'` when history was used, `'rma_profile'` otherwise; drop or condition the "no multi-year production history is modeled" note.
- **Positive regression:** A policy enrolled with 4 prior harvest years reports 4 bounded history yields and `aphSource:'state_history'`.
- **Negative regression:** A fresh enrollment without history reports `aphHistory: []` and `aphSource:'rma_profile'`; no caller argument can change either.

## CI-G — Low [source-verified] — caller deadline arguments silently ignored

- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.enroll_insurance` declares `salesClosingDay`, `acreageReportDay`, `premiumDueDay`; `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` `enroll_insurance.invoke` `ignoredArgs` only lists `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`.
- **Why:** The ignored-argument policy ("honoured, echoed or rejected") is violated: a caller can supply a deadline that is neither used nor reported back, contrary to the prompt's "caller-supplied deadline is a finding".
- **Exact fix:** Add `salesClosingDay`, `acreageReportDay`, `premiumDueDay` (and `dec10CutoffDay` if declared) to the handler's `ignoredArgs` filter alongside the existing four, or remove them from `TOOL_ARG_KEYS_BY_NAME` so they are not advertised. Keep `RMA_INSURANCE_DEADLINES` as the only deadline authority.
- **Positive regression:** `enroll_insurance {crop:'corn', salesClosingDay:1}` returns `ignoredArgs:['salesClosingDay']` and policy deadlines remain 74/196/227/344.
- **Negative regression:** A valid enrollment with no deadline arguments returns no deadline keys in `ignoredArgs` and still publishes `rmaDeadlines` 74/196/227.

## CI-H — Low [source-verified] — premium billing has no insufficient-cash rejection

- **Where:** `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` posts `insurance` debit / `cash` credit for the full farmer-paid share with no `payOrAccrue` or `postUncoveredObligation` guard.
- **Why:** Stage 8 asks for a specific, non-destructive, recoverable insufficient-cash path. A cash-poor farm is driven negative with only a `INSURANCE_PREMIUM_DUE` notice and no enabling tool; no minting occurs, but the agent cannot see or repair an unpaid premium deliberately.
- **Exact fix:** Use `ledger.ts#payOrAccrue` (or `finance/obligations-night.ts#postUncoveredObligation`) for the farmer-paid share: debit `insurance` for the gross farmer share, credit `cash` for the payable portion and `accounts_payable` for the remainder; emit a distinct `INSURANCE_PREMIUM_UNPAID` notice with `enablingTool: 'borrow_operating_line'` and keep the `premiumBilledYearIndex` stamp so it posts once.
- **Positive regression:** Cash 0, premium due 500¢ → 500¢ in `accounts_payable`, one unpaid notice naming `borrow_operating_line`, ledger balanced, `finance.cashCents` unchanged.
- **Negative regression:** Cash 5,000¢ → 500¢ debited from cash once, no unpaid notice, and a second Night with the same stamp posts nothing.

## Prompt-citation notes (historical, not re-reported as open)

- CI-01 — deadlines now publish 74/196/227 from `calibrated-finance.ts#RMA_DEADLINES` and `insurance-engine.ts#policyDeadlineDay`; **resolved**.
- CI-02 — fraud fine cash shortfall is posted to `accounts_payable` in `insurance-night.ts#insuranceSettlementNight`; **resolved**.
- CI-03 — economics not evidenced; recorded as "Not verifiable" in the verdict, not a source defect.
