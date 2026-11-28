# Futures-curve farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: The named spot-entry seam is fixed.** Futures entries and marks are expiry-dependent with published carry/convergence, and a curve read tool exists. Remaining gaps: maintenance uses spot P&L, there is no roll action or expiry-aware fee, and the published lens never exercises a curve.

**Lens:** Every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible. **Persona:** seed-1 agent reading the term structure, comparing near/deferred contracts and rolling a carry position.

## Method and evidence labels
- Design grounding: `lat.md/marketing-channels.md`, `lat.md/validity.md`, `lat.md/catalog-domains.md`, `lat.md/events-markets.md#Markets and risks#Contracts and futures`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun/dispatcher season, no model provider, no edits outside this folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: `get_futures_curve` exposes the ladder. |
| 2. Entry price | [stage-2-entry-price.md](stage-2-entry-price.md) | FIXED: `buy_futures` prices from the expiry-specific curve. |
| 3. Position fields | [stage-3-position-fields.md](stage-3-position-fields.md) | WORKS: expiry stored and read by marks/settlement. |
| 4. Deferred quote | [stage-4-deferred-quote.md](stage-4-deferred-quote.md) | WORKS: carry + convergence term structure. |
| 5. Fee bands | [stage-5-fee-bands.md](stage-5-fee-bands.md) | GAP: `CONTRACT_FEE_BANDS` is forward-family only. |
| 6. Roll/carry | [stage-6-roll-carry.md](stage-6-roll-carry.md) | GAP: no `roll_futures` action. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: engine curve quote wins. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Lens is a spot-price proxy; no curve exercised. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `FUTURES_CARRY_BPS_PER_DAY = 0.6`, `FUTURES_CONVERGENCE_DAYS = 120` (`engine/markets.ts:98-101`); aliases `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` at `:110-111`. (**source-verified**)
- `futuresQuoteCents` (`:578-620`) layers the expiry seasonal factor and bounded carry onto spot; `futuresMarkPriceCents` (`:626-655`) converges to the close on expiry. (**source-verified**)
- `get_futures_curve` (`tools/registry/quotes.ts:147-210`) returns a 6-point ladder (30/60/90/120/180/270 days) with `enablingTool:'buy_futures'`. (**source-verified**)
- Probe: spot corn 500c; quotes day 30 → 501c, day 300 → 503c; mark with expiry today → 500c. (**runtime-probed**)
- Committed artifact: lens row seed 3 `deltaCents:14950, pass:true`, no proxy flag. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Named spot-entry seam RESOLVED:** entry and mark are now expiry-dependent; term structure is published through `get_futures_curve`. (**source-verified** + **runtime-probed**)
- **Prior "term structure not observable before trade" RESOLVED:** `get_futures_curve` is a registered read-only dispatcher tool. (**source-verified**)
