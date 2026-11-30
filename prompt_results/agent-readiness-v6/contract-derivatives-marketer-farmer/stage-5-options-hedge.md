# Stage 5 — Options hedge

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `advanced-systems.ts#openOptionTool:676`, `#settleOptionTool:860`, `#get_options:170` | one entry each, `*` | source-verified |
| Reachable | `contractId`/`side`/`quantity`/`strikeCentsPerUnit` admitted; no exposure gate | **V35-02** | source-verified |
| Executed | `options.ts#openOptionPosition:202`, `#settleOptionPosition:392` | live | source-verified |
| Effective | engine-marked premium/margin/intrinsic/time value; caller price ignored | source-verified |
| Observable | `ignoredArgs` for caller mark/exercise (`:898-901`) | source-verified |
| Settled | `optionSettlementCashFlowCents:477-483` zero guard; `ALREADY_SETTLED:879` | **V35-01 FIXED** | source-verified |
| Repeatable | settled record clears `marginCents` | source-verified |

## Complete trace

Catalog contract/side/quantity/strike validation, premium and short margin are engine-derived; `settle_option` marks to `marketPrice` and ignores caller `underlyingPriceCents`/`exercise`. The prior money-mint path is fixed by three independent guards. The advertised physical-grain hedge constraint is still not enforced (`open_option` has no exposure check). Findings: **V35-01 FIXED**, **V35-02 (Medium)**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
