# Findings and fixes — crop insurance policy

## F-01 — High — generated provider schemas omit handler arguments

`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`/`ALL_TOOL_ARG_KEYS` omit `premiumRate`, `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`, `claimId`, `reportedDay`, `lossDay` (lossDay is present), `evidenceType` (present in REJECTED set). `src/farmbench/tools/registry.ts#fallbackInputSchema` closes generated schemas, so a native tool caller cannot send the very fields the handlers declare as ignored/what-if. For this entity the impact is **Low** because those fields are caller-proof by design, but the Exposed gate is still formally failed.
**Fix:** add the missing keys to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` or declare a hand-written `inputSchema` for `enroll_insurance`/`report_crop_loss` in `src/farmbench/tools/registry/insurance.ts`.
**Positive:** exported schema contains every key the handler reads/ignores. **Negative:** a new caller-supplied premium field remains ignored and reported in `ignoredArgs`.

## F-12 — Medium — `insurance_maintained` covenant is a policy-count proxy

`src/farmbench/engine/lender.ts#covenantInputsFromState:761` returns `(state.insurance?.policies?.length ?? 0) > 0`; a lapsed or wrong-crop policy still satisfies the covenant.
**Fix:** derive from `policyActive`/`cropClaimReadiness` for the crop being sold in `covenantInputsFromState`, passing the crop id through `CovenantInputs`.
**Positive:** an uninsured crop sale breaches the covenant. **Negative:** an active policy on the sold crop does not breach.

## F-09 — Medium — non-insurance deadlines omitted (no impact on this entity)

`src/farmbench/engine/observe-alerts.ts#namedDeadlines:378` fully publishes the RMA insurance deadlines (`:425-483`) but omits `OPERATING_LINE_DUE_DAY`/`COVENANT_CHECK_DAY`. Recorded for cross-cutting completeness; crop-insurance deadlines themselves are fully observable.
**Fix:** add loan/covenant deadline pushes as in the operating-line pack.
**Positive:** day-300 observation names the day-306 covenant check. **Negative:** no phantom deadlines when no loans exist.

## Non-findings (verified)

- `createInsurancePolicy` 15/137/200 and `preventedPlantingCents` 0.55 exist with live callers.
- `indemnityCents` is live in `finance/insurance-night.ts:233` and `settledYear` prevents double pay.
- No caller-supplied rate/premium/price reaches cash; `ignoredArgs` records overrides.
- No duplicate registrations for any insurance tool.
- `scoreEventResponse` is advisory only (`emergency-response.ts:68` writes `data.responseScore`; no scoring/NAV consumer found) — not treated as a payout.
