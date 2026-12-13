# Stage 5 - Dedupe

Prevented-planting and crop-loss claims do not share one per-acre-year key, so
the same acre-year can collect from both paths.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| PP claim identity | `pp_claim:<policy>:<event>:<year>` | source-verified `src/farmbench/engine/insurance-engine.ts:587-599` |
| PP paid marker | `pp_paid:<policy>:<event>:<year>` stamped at settlement | source-verified `insurance-engine.ts:576-586`, `:797-810` |
| PP acre pools | per crop-year and per policy-year | source-verified `insurance-engine.ts:631-660`, `tools/registry/insurance.ts:843-940` |
| PP settlement | due scheduled item only; no `settledYear` read or write | source-verified `insurance-engine.ts:681-827` |
| PP settlement caller | `settlementSweepsNight` | source-verified `finance/lending-night.ts:109-116` |
| Crop-loss identity | `policy.settledYear` | source-verified `finance/insurance-night.ts:147-154`, `:342-356` |
| Crop-loss acres | `policy.insuredAcres` (no PP netting) | source-verified `insurance-engine.ts:409-411` |
| Ordering | crop-loss settlement (176) before settlement sweeps (195) | source-verified `finance-system.ts:176`, `:195` |
| Shared key | none | source-verified (no `pp_` read in `insurance-night.ts`; no `settledYear` read in `settleDuePreventedPlanting`) |

## Trace

PP: `claim_prevented_planting` writes the scheduled item plus claim/acre markers
(`tools/registry/insurance.ts:843-940`) -> Night sweep pays it, stamps
`pp_paid` and removes the item (`insurance-engine.ts:681-827`). Crop loss:
`report_crop_loss` sets claim fields -> day-365 Night computes the shortfall
indemnity over `insuredAcres` and stamps `settledYear`
(`insurance-night.ts:268-356`). Neither path consults the other.

## Gates

- Exposed: **pass** - both paths are public tools plus Night settlement.
- Reachable: **pass** - an eligible event and an active policy.
- Executed: **pass** - each path posts once for its own identity.
- Effective: **fail** (F1) - the per-acre-year identity is not shared:
  - With a PP share <= 5% of insured acres the fraud branch does not fire, and
    the crop-loss indemnity is paid over all insured acres including the PP
    acres - the same acres are indemnified twice in one policy-year.
  - With a PP share > 5% the fraud branch fires on a lawful PP claim: the
    indemnity is denied and a 25%-of-premium fine is posted
    (`insurance-night.ts:192-247`), because PP acres are missing from
    `plantedAcres`.
- Observable: **partial** - the PP not paid markers are visible, but no readout
  reconciles PP acres with the crop-loss base.
- Durable: **pass** - markers persist in `programsState.funds`.

## Source-derived arithmetic

Policy: 100 insured acres, 50 planted, 50 prevented. PP pays
`50 * guarantee * 0.55`. At day 365 `plantedAcres = 50`, `insuredAcres = 100 >
52.5`, so the fraud branch denies the crop-loss indemnity and fines
`0.25 * premiumCents`. With 2 PP acres the fraud branch does not fire, and the
indemnity multiplies the shortfall by 100 acres although only 98 acres were
planted.
