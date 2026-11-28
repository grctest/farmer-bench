# Options-pricing farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Largely ready with a book-vs-ledger premium mismatch.** The flat-premium seam is fixed: premium is intrinsic plus square-root time value, marks are nightly, margin calls post cash, and tool routes are live. The stored premium omits the standing factor applied to paid cash, and time value uses a synthetic 365-day window.

**Lens:** Flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls. **Persona:** seed-1 agent opening an option, checking valuation, watching marks and answering a margin call.

## Method and evidence labels
- Design grounding: `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, `lat.md/validity.md`, `lat.md/enterprise-economics.md#Enterprise economics#Options and negotiation`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun/dispatcher season, no model provider, no edits outside this folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: contracts and option positions are observable. |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | FIXED seam; stored premium omits standing applied to cash. |
| 3. Time value | [stage-3-time-value.md](stage-3-time-value.md) | WORKS with a synthetic 365-day window. |
| 4. Marking | [stage-4-marking.md](stage-4-marking.md) | WORKS: nightly mark against live close. |
| 5. Margin call | [stage-5-margin-call.md](stage-5-margin-call.md) | WORKS: real cash debit via `postOptionMarginCalls`. |
| 6. Tool route | [stage-6-tool-route.md](stage-6-tool-route.md) | WORKS: `open_option` / `settle_option` mutate state and cash. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS; Low schema allowlist nit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash, but lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `quoteOptionPremiumCents` (`engine/options.ts:64-115`) = `max(catalogFloor, intrinsic + sqrt-time value) × standingFactor`; `optionPremiumCentsPerUnit` (`:136-161`) uses the full quote when close and days are supplied. (**source-verified**)
- Probes: flat premium 25c vs live in-the-money premium 202c; `optionTimeValueCents` 90-day remaining → 2c; `optionMarginCallCents` short 10 units at 700c with 750c posted and 20% maintenance → 650c. (**runtime-probed**)
- Night wiring: `markOptionsToMarket` and `postOptionMarginCalls` are called at `engine/market-system.ts:330-331`. (**source-verified**)
- Committed artifact: lens row seed 3 `deltaCents:15950, pass:true`, no proxy flag. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Named flat-premium seam RESOLVED:** premium is intrinsic + sqrt-of-time, floored at the catalog rate, with no caller mark. (**source-verified** + **runtime-probed**)
- **Prior "no option positions in Observation" RESOLVED:** `engine/observe-views.ts:733-760` publishes an options slice with mark value and enabling tool. (**source-verified**)
