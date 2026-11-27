# Audit index — `combine_harvest` custom-hire service

**Verdict: Partially functional.** The one hireable service is exposed once, capacity/rate math is state-derived, a synthetic `WO-CONTRACTOR-HARVEST` really reaches `applyCropWorkOrderCompletion` only for a `mature` stand, and the expense posts once with +2/−3 standing. Documented 8-week surface (`get_machinery_status` publishes 9), `ceil(rateCents/10)` quoting (source uses whole-cent rounding) and "immediate below-quote rejection" (source enforces the quote floor only on future bookings) are drifts. **Technical support:** present for both immediate and booked paths. **Economics:** real 3500–8750¢/acre charge; no per-seed profitability claim.

**Frame:** seed `farmbench`, ruleset `standard`, catalog opening, 365-day horizon (week 30 within the run). Source-only: no runtime probe, no `bun test`, no check chain. Classes: source-verified / committed-artifact / runtime-probed(none) / historical.

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/discovery | `stage-1.md` | Partially functional |
| 2 Real work versus record | `stage-2.md` | Partially functional |
| 3 Seasonal windows | `stage-3.md` | Partially functional |
| 4 Booking/lead/capacity | `stage-4.md` | Partially functional |
| 5 Pricing/reputation | `stage-5.md` | Partially functional |
| 6 Quality gates | `stage-6.md` | Partially functional |
| 7 Cancellation/failures | `stage-7.md` | Functional with drift |
| 8 Field/herd/machine/staff | `stage-8.md` | Partially functional |
| 9 Settlement/NAV | `stage-9.md` | Functional |
| 10 Standing/reputation | `stage-10.md` | Functional |
| 11 Observation/next tool | `stage-11.md` | Partially functional |
| 12 Profit/repeatability | `stage-12.md` | Partially functional |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source, test, config, catalog or `lat.md/` file was modified.
