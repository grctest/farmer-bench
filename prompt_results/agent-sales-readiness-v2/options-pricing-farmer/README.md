# Options-pricing farmer — agent sales-readiness audit

Lens: **flat catalog premium versus intrinsic plus square-root time value, marks and short-option margin calls.**
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).
Codebase: `/workspace/farmer-bench`. Seed reference: `--seed 1` (the committed reference baseline carries seeds `1/2/3` with `scenarioSeed` 1).

**Verdict: NOT READY.** The live option quote is genuinely intrinsic + sqrt-of-time (floored by the catalog rate), the nightly mark persists, and short-option margin calls post real ledger cash. But the option book never enters NAV or terminal settlement: an open short's liability is off-book, so writing options late in the season inflates the score, and the only named margin-call remedy (`settle_option`) refuses an open short before expiry.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Contracts and positions are exposed, but the preview tool cannot see a live quote. |
| 2 | Premium | [02-premium.md](02-premium.md) | Live open path prices intrinsic + time value; the two-argument helper stays flat. |
| 3 | Time value | [03-time-value.md](03-time-value.md) | Real `sqrt(remaining/totalDays)` decay, but two different time-value bases. |
| 4 | Marking | [04-marking.md](04-marking.md) | Nightly marks persist from the evening close; they never reach NAV. |
| 5 | Margin call | [05-margin-call.md](05-margin-call.md) | Real cash debit, no cure path, no liquidation, moneyness ignored. |
| 6 | Tool route | [06-tool-route.md](06-tool-route.md) | `open_option`/`settle_option` mutate state and post; provider schemas have gaps. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Caller marks, premiums, volatility and exercise are rejected and echoed. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Committed seed-1 probe opens/settles a long; no artifact covers marks, shorts or margin calls. |

See [findings-and-fixes.md](findings-and-fixes.md).

## What works / what does not

- **Works (source-verified):** engine-close premium with intrinsic and sqrt-time value; catalog floor; nightly persisted marks; real premium, margin and settlement postings; caller-supplied price/mark/volatility/exercise rejection; option contract and position read tools; auto-settlement at expiry.
- **Broken or missing (blocking):** option marks and open liabilities are absent from the NAV fold and terminal settlement (score can be minted by writing options); a short margin call has no agent remedy and no forced-liquidation backstop; maintenance margin ignores intrinsic liability.
- **Advisory / cosmetic:** the `options-pricing-farmer` counterfactual lens is a corn spot sale; the `options` advice topic has no consumer; the option contract preview always shows the flat catalog number.

## Evidence labels

- **source-verified** — read in this checkout (`src/**`, `lat.md/**`, `README.md`).
- **schema-probed** — live `exportToolSchemas()` output from this checkout (bun, no simulation).
- **function-probed** — direct call of pure `options.ts` helpers (bun, no simulation, no run).
- **committed-artifact** — checked-in reference JSON, not re-executed here.
- **runtime season** — none: the operator forbids running the test suite or a full season for compute reasons, so no 365-day run was executed.
