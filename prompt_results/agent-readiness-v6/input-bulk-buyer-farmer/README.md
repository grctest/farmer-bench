# Input bulk-buyer farmer - readiness audit (v6 re-run)

Persona: a procurement timer whose edge is buying low - bulk fuel, fertilizer and chemicals inside stock caps, keeping the yard tank and sheds full through shocks.
Prompt: `prompts/scenario-prompts/65-input-bulk-buyer-farmer.md`.
Fixed setup for any cited run: seed 1 (or the artifact's recorded seed), current ruleset, opening scenario "standard diversified farm", 365 days. Runtime was **not re-probed**; every claim is **source-verified**, **committed-artifact** or **historical**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. Input ordering, quotes, bulk discounts, shocks, rationing, prepaid delivery and the bounded inventory carry charge are wired. The fuel loop is broken: yard deliveries and diesel orders create lots with no persisted fuel grade, and machine yard-refuelling refuses ungraded diesel, so the bulk-fuel edge dies once the opening graded stock is burned. The macro energy leg is also dead and the delivery price is floored at the fallback.
- Economic result: **not established**. No fixed-seed 365-day run was executed; bulk vs just-in-time vs shocked vs overbought outcomes are unmeasured.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Macro pricing | [stage-2-macro-pricing.md](stage-2-macro-pricing.md) | Partially functional |
| 3 Bulk fuel | [stage-3-bulk-fuel.md](stage-3-bulk-fuel.md) | Not functional (ungraded yard fuel) |
| 4 Bulk inputs | [stage-4-bulk-inputs.md](stage-4-bulk-inputs.md) | Functional with cap/alias drifts |
| 5 Shocks | [stage-5-shocks.md](stage-5-shocks.md) | Functional |
| 6 Cash interplay | [stage-6-cash-interplay.md](stage-6-cash-interplay.md) | Functional (carry cost bounded) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 1, Medium 3, Low 5.
Method: [verification.md](verification.md).
