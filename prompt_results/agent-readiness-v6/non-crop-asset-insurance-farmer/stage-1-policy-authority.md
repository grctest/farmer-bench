# Stage 1 — Policy authority

Coverage, premium and deductible come from the catalog/state record; caller rates are ignored and a unique policy with a renewal day is persisted. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `insuranceToolEntries` (registry/insurance.ts:62) purchase/quote/claim tools |
| Reachable | Pass | cash + insurable machine/structure from catalog/state |
| Executed | Pass | `nonCropPremiumCents` (non-crop-insurance.ts:17) posts one premium and writes a policy |
| Effective | Pass | `coinsurancePayoutCents` and `deductiblePayoutCents` from persisted policy terms |
| Observable | Pass | policy status reports premium, renewalDay, sum insured, deductible |
| Settled/durable | Pass | policy id and applications persisted; Night insurance pass |
| Repeatable | Pass | duplicate policy id refused; renewal premium uses claim count |

## Complete trace

- **Public tool / schema:** `insuranceToolEntries` (registry/insurance.ts:62) — buy policy, get quote/status, file claim; args resolved from catalog policy definitions, `sumInsuredCents/rate` caller values are echoed as ignored.
- **Registration / predicate:** `insuranceToolEntries` → `TOOL_REGISTRY` (registry.ts:166); provider-visible schemas; `invokeTool`.
- **Handler:** `registry/insurance.ts` purchase branch posts a `professional_fees`/`cash` ledger entry and appends a `noncrop_policy:<id>` application marker.
- **Engine mutation:** `nonCropPremiumCents:17`, `coinsurancePayoutCents:35`, `deductiblePayoutCents:83`, `renewalPremiumCents:236`.
- **Scheduler / Night:** `engine/finance/insurance-night.ts` advances policy lifecycle.
- **Persisted state / invariants:** `programsState.applications`, policy record, ledger; `state/invariants-insurance.ts` validates claim/policy fields.
- **Observation / alert:** policy status and `observe-alerts.ts` lapse index (`:634`).
- **Ledger / NAV:** one premium posting at purchase; no NAV mint.
- **Source symbols:** `non-crop-insurance.ts#nonCropPremiumCents:17`, `#coinsurancePayoutCents:35`, `#deductiblePayoutCents:83`; `registry/insurance.ts#insuranceToolEntries:62`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `claimNoticeMet`, `noticedLossDay`, `underwriterInspection` (0 callers), `indemnityCentsFromPolicy`. Historical stage analysis above is retained.
