# Stage 6 — Pricing and reputation

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Premium from policy terms | Pass | `rmaInsurancePremiumCents(crop, coverage, acres)` (`insurance.ts:308-315`; `insurance-engine.ts:228-242`). |
| Indemnity from policy + observed loss | Pass | `indemnityCentsFromPolicy` reads harvest log and field acres (`insurance-engine.ts:264-292`). |
| No caller-supplied economics | Pass | `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` echoed as ignored (`insurance.ts:273-278`); appeal args ignored (`833-842`). |
| Standing band cannot override indemnity | Pass | No reputation input in indemnity or appeal decision (`insurance-engine.ts:553-603`). |
| Integer cents | Pass | `Math.round` throughout (`insurance-engine.ts:241,261,286,300`). |
| Indemnity ≤ covered loss | Pass | `shortfall = max(0, guaranteed − actual)` (`insurance-engine.ts:260-261`). |
| Non-crop loss not caller-inflated | Pass | `lossCents` is a hint clamped to documented loss (`insurance.ts:935-955,1222-1261`). |

## Trace

- **Tool / schema:** `enroll_insurance`, `report_crop_loss`,
  `appeal_insurance_denial`, non-crop claim tools.
- **Handler:** inline closures.
- **Engine mutation:** policy premium; settled indemnity.
- **Scheduler / Night:** `insurance-night.ts:56-128` premium,
  `268-366` indemnity.
- **Persisted state / invariants:** premium/total validated
  (`invariants-insurance.ts:26-58`).
- **Observation / alert:** status totals (`observe.ts:1256-1263`).
- **Ledger / NAV:** `insurance` debit / `cash` credit for premium; `cash` debit
  / `other_income` credit for indemnity.
- **Source symbols:** `rmaInsurancePremiumCents`, `indemnityCentsFromPolicy`,
  `insuranceSubsidyCents`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

No caller-controlled economics found in the crop path. The non-crop path is
also clamped to evidence.
