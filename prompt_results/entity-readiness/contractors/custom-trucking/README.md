# Audit index — `trucking` custom-hire service

**Verdict: Partially functional.** Exposure, 900¢/acre curve, 50-crew-day pool, week-31 peak, reputation and 25% penalty are source-verified. The prompt's "recorded only, no field effect" holds for the future-booking path but not for an immediate hire with `lotId` + `bushels`, which calls `applyHaulWorkOrder` and moves grain into elevator receiving. No CDL/axle check exists in the contractor branch; those rules belong to the operator/delivery path. **Technical support:** partially present. **Economics:** real 900–2250¢/acre charge; no seed profitability claimed.

**Frame:** seed `farmbench`, `standard`, catalog opening, 365 days. Source-only; no dispatcher probe/test/check chain/provider.

| Stages | Files |
|---|---|
| 1–6 identity, effect, windows, booking, pricing, quality | `stage-1.md` … `stage-6.md` |
| 7–12 cancellation, interaction, settlement, standing, observation, profit | `stage-7.md` … `stage-12.md` |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source/test/config/catalog/`lat.md/` file was modified.
