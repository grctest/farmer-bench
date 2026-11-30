# Stage 4 — Nutrient hand-off (`applyDigestate` → `applyNutrients`)

**Bottom line: PARTIAL (SM-02).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_digestate` is the only public mutation for digestate→soil (`diversification.ts:456`). |
| Reachable | PASS | Field must exist, must not be an energy site, and must not have been applied the same day (`diversified-enterprises.ts:1104-1124`). |
| Executed | PARTIAL | Calls `applyNutrients(field.soil, { nitrogenKgHa })` at `:1173`, the same writer used by crop operations (`crop-operations.ts:266`), harvest (`crop-completion-harvest.ts:564`) and manure (`manure-application.ts` consumers). No caller-supplied nutrient value is read. |
| Effective | PARTIAL | Soil nitrogen rises by `max(1, round(appliedKg × 0.075))` (`:1169`); phosphorus and potassium are not applied (SM-02), and residue is credited separately (`:1174`). |
| Observable | PASS | `nitrogenKgHa` returned; `get_field_status`/soil report exposes soil N/P/K (`observe-views.ts:1575-1583`). |
| Settled | PASS | One soil write and one inventory consumption per successful call. |
| Repeatable | NOT PROBED | Same-day repeat refused by source. |

**Now-fixed.** The prompt premise of a second nutrient writer does not reproduce: `ecosystem`/`soil.ts#applyNutrients` is the single authority and `applyDigestate` reuses it. **Residual SM-02** narrows the claim to N/P/K completeness.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **nutrient handoff**, the current source is partially functional: `engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG/#applyDigestate`, `engine/waste-system.ts#pollutionRiderPremiumCents`, `engine/market-system.ts#byproductSaleGate`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`. The open item on this stage is CLN-01 (Overdraft distress fee compounds nightly) SM-03 (Advertised NAV delta does not match `computeNav`). No runtime provider or full test suite was run.
