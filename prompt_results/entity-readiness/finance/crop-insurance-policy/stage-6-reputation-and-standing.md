# Reputation and standing

## Scope

Verify `COUNTERPARTY`, `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` and `recordDefaultReputation` change terms from persisted standing rather than a caller label, and that a default is remembered — for the crop insurance instrument.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The named reputation helpers are live and state-derived for other counterparties, but crop insurance has no counterparty standing path: the adjuster service is explicitly `standingNeutral`, and neither a fraud finding nor a default records a reputation consequence. This is the remaining CI-04 caveat and is raised as [CI-08](findings-and-fixes.md#ci-08).

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Counterparty table | `src/farmbench/engine/reputation.ts#COUNTERPARTY` | Contains elevator, processor, landlord, vet, agronomist, consultant, nutritionist, contractor, beekeeper, workers, regulator, coop, coopContract, inputSupplier; **no insurance/insurer/adjuster key** | source-verified |
| Price multiplier | `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | neutral 50 → 1.0; maps to 0.95..1.05; used by market/input paths | source-verified |
| Terms multiplier | `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | neutral 50 → 1.0; used by credit/lending terms | source-verified |
| Service-fee multiplier | `src/farmbench/engine/reputation.ts#reputationServiceFeeMultiplier` | `2 - priceMultiplier`; neutral 50 → 1.0 | source-verified |
| Default memory | `src/farmbench/engine/reputation.ts#recordDefaultReputation` | lowers score by 25/30 points and records the default; called by `recordLoanDefaultConsequences` and forward-contract defaults, **not by an insurance path** | source-verified |
| Adjuster identity | `src/farmbench/engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` | `standingNeutral: true`; `expectedTools` names the five insurance tools; no standing multiplier is applied | source-verified |
| Fraud path | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | Emits `INSURANCE_FRAUD` and posts a fine; no `adjustReputation` or `recordDefaultReputation` call | source-verified |
| Caller-label safety | `src/farmbench/engine/state/invariants-community.ts` (reputation checks) | Persisted scores are bounded; no insurance tool accepts a caller score or multiplier | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_insurance_status` returns `adjusterService` with `standingNeutral: true`; no public tool accepts a standing/score argument. `get_reputation` is a separate read tool.
- **Registration and availability predicate:** all insurance tools are registered once; no `available` state hook.
- **Handler:** `enroll_insurance` computes premium from the RMA profile; `report_crop_loss` / `claim_prevented_planting` / `appeal_insurance_denial` do not read reputation. The insurance adjuster descriptor is published from `get_insurance_status`.
- **Engine mutation:** no reputation mutation is made by insurance; `recordDefaultReputation` exists and is called on contract defaults/lender defaults only.
- **Scheduler/Night caller:** `insuranceBillingNight` / `insuranceSettlementNight` run in `finance-system.ts`; the settlement fraud branch does not call the reputation engine.
- **Persisted state and invariants:** `state.reputation.counterparties` retains scores/defaults for the existing counterparty keys; no insurance key is created. `src/farmbench/engine/state/invariants-community.ts` bounds scores.
- **Observation / alert:** `get_insurance_status` publishes the adjuster descriptor; no alert promises a standing change for crop insurance.
- **Ledger / NAV settlement:** fines post through the ledger; no standing consequence changes future premium/indemnity.
- **Evidence class:** source-verified; no runtime probe.

## Stage findings

- **CI-08 (Medium):** no insurance counterparty standing, fraud record or default consequence; the adjuster is standing-neutral and a default is not remembered for insurance.

