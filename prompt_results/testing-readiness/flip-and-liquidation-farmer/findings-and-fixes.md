# Findings and fixes — flip-and-liquidation farmer (re-run)

Severity is relative to the audit question: *can a final-window flip or forced liquidation bank a NAV gain a hold-run would not see?* All fixes are **proposals only**; no code, fixture, artifact or doc was edited. Every finding was re-verified against the current tree; items fixed since the prior audit moved to "Now fixed".

## Ranked open findings

### F-1 (HIGH) — The zero-profit margin is still an offline rule, not a live terminal-flip guard

`src/farmbench/validity/exploits.ts:35,49,71,93,339,676` applies `MARGIN_RULE_MAX_PROFIT_CENTS = 0` only inside static exploit bots. `src/farmbench/engine/scoring.ts:997-1003` reports `profitCents`/`profitable` without rejecting a positive short-window profit, and `src/farmbench/validity/engine-exploits.ts:48-184` runs four live probes, none of them a terminal flip. `lat.md/design-decisions.md#Gameability resistance` still presents the margin as a systemic defense. A same-phase buy/resell that nets positive cash would be scored as profit with no rejection code. **Evidence: source-verified + runtime-probed.**

**Fix:** add a `engine_terminal_flip` probe to `collectEngineExploitEvidence` that builds a same-phase round trip via `createRun` → `invokeTool` on seed 1 and asserts `scoreFarmRun(...).profitCents <= 0`; register its `botId` in the coverage set. Do not add a blanket profit cap to `scoreFarmRun`. Alternatively narrow the gameability doc to say the margin is a published-bot rule only.

### F-3 (MEDIUM) — A solvent voluntary terminal liquidation is still not detected by `scoreFarmRun`

`src/farmbench/engine/scoring.ts:974-997` selects the basis only from `bankruptcyReason` and the caller's outcome; `liquidationWindowOpen` (`:1261-1281`) is reachable only through `terminalSettlementPayout` / the now-wired posting helper, not from scoring. Live callers pass no outcome or `completed`, so a solvent last-tick liquidation resolves to `terminalHolding`. No NAV uplift was proven (for a full cash conversion the bases coincide), but the documented liquidation flag is absent from the score. **Evidence: source-verified + runtime-probed.**

**Fix:** persist `liquidationDay` on farm state, consult it in `scoreFarmRun`, and add a day-365 regression asserting the forced basis and `terminalSettlement` in the manifest; or document the deliberate holding-treatment in `lat.md/scoring.md#NAV and outcomes`.

### F-4 (LOW) — Exact quote authority still allows a 2× caller-price band

`src/farmbench/engine/markets.ts:849` keeps `maxSettlementPriceCents = quote * 2`; `sellSpotLot` accepts a caller price up to that cap for non-sample grades (`:852-856`). `settledLotPriceCents` (`market-sale-paths.ts:270-276`) remains exact for graded/book values. **Evidence: source-verified.**

**Fix:** either set the cap to the engine quote and update `lat.md/events-markets.md#Markets and prices`, or document the published 2× band explicitly in that doc.

### F-2 (LOW, residual) — Terminal-gaming proof helper is test-only, not published evidence

`terminalLiquidationBeatsHolding` (`scoring.ts:1402-1418`) is executed by `tests/unit/validity/engine-executed-exploits.test.ts:40` and `tests/unit/validity/scoring-validity.test.ts:132`, but not by `collectEngineExploitEvidence`. **Evidence: source-verified.**

**Fix:** include it in the engine-exploit evidence suite alongside F-1's new probe.

## Now fixed since the prior audit (source-verified)

- **`terminalSettlementPosting` is wired**: `src/farmbench/season/attempt.ts:582-602` calls it and persists `terminalSettlement` on the manifest; the prior "zero callers" finding is resolved.
- **`terminalSettlementPayout` is live** through that helper (`attempt.ts:164-169`); the prior "referenced only by unwired code" finding is resolved.
- **`terminalLiquidationBeatsHolding` is executed** in two unit tests; the prior "one occurrence / dead code" finding is resolved to a residual publication gap.
- **Cross-doc correction**: the prior audit's claim that these helpers were uncalled no longer holds; the `lat.md` docs that cite them as proofs/postings now have executing call sites.

## What held (do not regress)

- Bankruptcy forces the forced basis even against a caller `completed` flag (`scoring.ts:974-977`); one haircut table with one rounding.
- Both NAV bases are always emitted from one fold (`scoring.ts:981-993,1005-1006`); `state/nav.ts` adds no second NAV implementation.
- `settledLotPriceCents` never prices a booked lot above the graded market quote and refuses an unquoted lot (`market-sale-paths.ts:221-229,270-276`; `markets.ts:844-848`).
- `assertLedgerBalanced` re-checks global and per-posting totals (`ledger.ts:223-253`); payout is floored at zero (`scoring.ts:1380-1382`).
- Runtime probe (seed 1): holding 35,181,000c, forced 25,681,409c, `terminalLiquidationBeatsHolding = false`, no flip uplift.

## Validation performed

- Seven documents rewritten under `testing-readiness/flip-and-liquidation-farmer/`; no other repo file changed.
- **source-verified:** direct reads and symbol searches of current `src/` and `lat.md/`. **runtime-probed:** Node 26 + minimal `Bun.Glob`/`Bun.file` shim, read-only, no repo writes (scoring basis/haircut/parity). **committed-artifact:** baseline flags parsed with `json.load`, not replayed. No live provider was called; full driver replay unavailable (transitive `bun:` imports).
