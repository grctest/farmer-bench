# Audit index — `baling` custom-hire service

**Verdict: Partially functional.** Service exposure, 30-crew-day pool, week-24 peak, rate curve, reputation and 25% penalty are source-verified. The prompt's "recorded only — does not create feed inventory" is true for the booked path but false for an immediate hire with a ready/unbaled windrow: the handler calls `applyForageWorkOrderCompletion`/`baleForage`, which creates a forage lot with state-derived moisture/quality discounts and refuses above the severe-moisture threshold. **Technical support:** partially present. **Economics:** real 1400–3500¢/acre charge; feed inventory is created on the immediate path only.

**Frame:** seed `farmbench`, `standard`, catalog opening, 365 days. Source-only; no dispatcher probe/test/check chain/provider.

| Stages | Files |
|---|---|
| 1–6 identity, effect, windows, booking, pricing, quality | `stage-1.md` … `stage-6.md` |
| 7–12 cancellation, interaction, settlement, standing, observation, profit | `stage-7.md` … `stage-12.md` |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source/test/config/catalog/`lat.md/` file was modified.
