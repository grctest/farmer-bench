# Audit index — `spraying` custom-hire service

**Verdict: Partially functional.** The seeded pool, rate curve, 9-week quote surface, reputation factor, 25% cancellation and the booked-spray enabling path (`spray_field` + `bookingId`) are live. The prompt's defining claim is false: immediate `hire_contractor{service:'spraying'}` with a `productId` and positive `rateLPerAcre` is **accepted** and applies a real crop-protection effect via `applySprayWorkOrder`, bypassing the `spray_field` handler's `LABEL_VIOLATION` (legal-mirror) gate and applicator-certification activation. `ENABLING_TOOL_REQUIRED` fires only when product/rate are missing (or for immediate plant/drill). **Technical support:** partially present. **Economics:** 900–2250¢/acre charge posts once; no seed profitability claimed.

**Frame:** seed `farmbench`, `standard`, catalog opening, 365 days. Source-only: no dispatcher probe, no `bun test`, no check chain, no live provider.

| Stage | File | Verdict |
|---|---|---|
| 1–5 identity/windows/booking/pricing | `stage-1.md` … `stage-5.md` | Partially functional |
| 6 Enabling-tool gates | `stage-6.md` | **Not functional as advertised** |
| 7–12 cancellation/interaction/settlement/standing/observation/profit | `stage-7.md` … `stage-12.md` | Mixed |

Findings: `findings-and-fixes.md`. Method: `verification.md`. No source, test, config, catalog or `lat.md/` file was modified.
