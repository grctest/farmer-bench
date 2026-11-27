# Audit index — `hauling` custom-hire service

**Verdict: Partially functional.** Service exposure, 700¢/acre curve, 60-crew-day pool, peak 31, reputation and 25% penalty are source-verified. The prompt's central claim — "recorded only, a booked cost and crew-day ledger with no field effect" — holds for the **future-booking** path (`effectKind:'recorded_only'`, Night posts cost only), but an **immediate** hire with `lotId` + positive `bushels` calls `applyHaulWorkOrder`, removes grain from the named lot, creates an elevator receiving lot and posts a handling fee. No third path silently moves grain on a *booking*. **Technical support:** partially present. **Economics:** recorded cost is real; grain movement is a separate, also-real path.

**Frame:** seed `farmbench`, `standard`, catalog opening, 365 days. Source-only; no dispatcher probe/test/check chain/provider.

| Stages | Files |
|---|---|
| 1–6 identity, effect, windows, booking, pricing, quality | `stage-1.md` … `stage-6.md` |
| 7–12 cancellation, interaction, settlement, standing, observation, profit | `stage-7.md` … `stage-12.md` |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source/test/config/catalog/`lat.md/` file was modified.
