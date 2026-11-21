# Stage 5 — Options hedge

**Question:** can the agent pay premium/margin, value intrinsic and time value, exercise or expire, and settle without physical delivery — and do adverse hedges post real losses?

## Intended behavior (design docs)

`lat.md/enterprise-economics.md#Options and negotiation`: option premium, intrinsic/time value, margin, exercise decision and settlement; negotiation sessions model bilateral bargaining. `lat.md/events-markets.md#Contracts and futures`: initial/maintenance margin with forced-liquidation consequences, and `futuresSettlementEntries` builds the balanced margin-release/P&L posting for both voluntary close and Night liquidation. `lat.md/finance.md#Ledger` requires balanced postings; options must be NAV-neutral under exploit checks (`lat.md/validity#Exploits, metamorphic, and counterfactual`).

## What works now (seed 1, probe d)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Long option premium | `open_option` `src/farmbench/tools/registry/advanced-systems.ts:580` → `optionPremiumCentsPerUnit` `src/farmbench/engine/options.ts:28` | OK; 10 corn calls strike 400 → 16¢/unit premium (160¢) debited `marketing`, credited `cash`; INV+LEDGER OK |
| Intrinsic/time value & exercise | `options.ts:117`, `:137`, `:196` (`shouldExerciseOption`) | OK; long call ITM at engine mark 460 > 400 → `shouldExerciseOption` true |
| Settle without physical delivery | `settleOptionPosition` `options.ts:207` via `settle_option` `advanced-systems.ts:726` | OK; exercised at engine mark → +600¢ cash, caller `underlyingPriceCents:99999` reported in `ignoredArgs`, position `exercised`, `realized:600`; no inventory/delivery touched |
| Short-option margin | `optionMarginCents` `options.ts:52` | OK; 10 short puts strike 400 → 600¢ margin posted (`margin` debit / `cash` credit), premium credited; INV+LEDGER OK |
| Maintenance margin call | `optionMarginCallCents` `options.ts:307` wired by Night lifecycle `src/farmbench/engine/financial-lifecycle.ts:157-190` | OK; posts a `margin` debit / `cash` credit and raises `marginCents` (code-verified; probe d did not cross the floor) |
| Futures open/close | `buy_futures` `src/farmbench/tools/registry/markets.ts:1185` (8% initial margin, `markets.ts:46`), `close_position` `markets.ts:1294` | OK; 100 bu long at 460 → 3,680¢ margin posted |
| Adverse hedge posting | `futuresSettlementEntries` `src/farmbench/engine/market-system.ts:668` | OK; forced mark 230 (−50%) → loss −23,000¢, cash returns `max(0, 3680−23000)=0`, `marketing` debit 23,000, `accounts_payable` credit 19,320; INV+LEDGER OK (CDM-05, Critical FIXED) |
| Night forced liquidation | `enforceFuturesMaintenance` `market-system.ts:717` (4% floor, `markets.ts:49`) | Code-verified; shares the same balanced helper and emits `MARGIN_LIQUIDATION` |
| Negotiation settlement | `negotiation.ts:174`, `:256`, `:377`; `settle_negotiated_sale` `advanced-systems.ts:452` | Code-verified; engine mark seeds the reservation, caller `fairPriceCents` ignored (`negotiation.ts:285-300`), agreed price banded to `[0.5x, 2x]` of the engine mark (`negotiation.ts:52-69`) → no caller-price mint (CDM-06, High FIXED) |

Options are cash-only; there is no OTC/physical path, which is exactly what a "pure hedge" persona wants. Both option and futures argument keys are present in the provider fallback schemas (`src/farmbench/tools/input-schema-fallbacks.ts`; `exportToolSchemas` probe), so native tool callers can supply `strikeCentsPerUnit`, `quantityBu`, `side`, `positionId`, etc.

## What is broken or missing now

- No functional break was found in stage 5. Residual design caveats:
  - Catalog option contracts expire on day 20 (`opt-corn-call-dec` etc., catalog confirmed in probe), so a season-long hedge requires repeated re-opening; there is no option-roll tool. Documented in the sibling audit; not re-litigated here.
  - A futures loss beyond posted margin becomes an `accounts_payable` obligation (balanced but uncollateralized); it appears in the standard obligations wall (`get_upcoming_obligations`) but is not flagged as a hedge tail.
  - `place_limit_order` remains notice-only (`fillSimulated:false`), so it is not a hedge-execution seam (stage 3, CDM-09).

## Exact fixes

1. Keep the shared `futuresSettlementEntries` helper and add a regression that forces the maintenance floor at Night and asserts `MARGIN_LIQUIDATION` + `assertLedgerBalanced` (CDM-05 is fixed; do not regress it).
2. Keep the engine-mark binding on `open_negotiation`/`make_negotiation_offer` and the `[0.5x,2x]` settlement band (`negotiation.ts:52-69`) with the mint regression (CDM-06).
3. If a season-long option hedge is intended, add an option-roll tool or lengthen catalog expiries; otherwise document the 20-day horizon in `lat.md/enterprise-economics.md#Options and negotiation`. Keep `optionMarginCallCents`' Night caller (`financial-lifecycle.ts:157`) intact.
