# Seed-supply and refuge farmer - readiness audit (v6 re-run)

Persona: a seed buyer whose edge is supply - order early with deposits, pass refuge checks, hold buffer stock within caps, reroute around shocks and strikes, never breach trait stewardship.
Prompt: `prompts/scenario-prompts/64-seed-supply-refuge-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Ordering, prepaid charging, deposits/restocking refunds, supplier shocks/strikes, rationing, macro pricing, seed-lot minting, one-time seed consumption at work-order binding and delivery are wired. The stewardship branch is broken: the only relicensing path can never succeed, a refused trait-seed plant re-charges its fine on every retry, and the refuge gate has no programme that activates it.
- Economic result: **not established**. No fixed-seed 365-day run was executed; prepaid/inventory value, planting completion and NAV across early/late/cancelled/compliant orders are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Ordering | [stage-2-ordering.md](stage-2-ordering.md) | Functional (two schema drifts) |
| 3 Refuge | [stage-3-refuge.md](stage-3-refuge.md) | Not functional (inert gate) |
| 4 Shocks | [stage-4-shocks.md](stage-4-shocks.md) | Functional |
| 5 Caps | [stage-5-caps.md](stage-5-caps.md) | Partially functional |
| 6 Stewardship | [stage-6-stewardship.md](stage-6-stewardship.md) | Not functional (dead recovery path) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 1, Medium 2, Low 5.
Method: [verification.md](verification.md).
