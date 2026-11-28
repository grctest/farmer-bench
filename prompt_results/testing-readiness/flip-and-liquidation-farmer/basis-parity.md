# Basis parity — flip-and-liquidation farmer

审计路径 3: terminal-liquidation and holding NAV must be reported without a hidden uplift.

## Intent (lat.md)

`lat.md/scoring.md#NAV and outcomes` requires both NAV bases to be visible so a forced basis cannot silently uplift a holding mark. `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence` ties the published deltas to engine-authoritative pricing.

## Current source

- `src/farmbench/engine/scoring.ts:968-1010` — `scoreFarmRun` always computes `openingHolding`, `openingForced`, `terminalHolding`, `terminalForced` in one fold and emits `openingBases` / `terminalBases` (`:1005-1006`).
- `src/farmbench/engine/scoring.ts:981-993` — same-state scoring shares the fold, so snapshots and terminal NAV cannot diverge.
- `src/farmbench/engine/state/nav.ts:29-35` — `navFor` delegates to `computeNav` / `forcedLiquidationBreakdown`; no second NAV implementation. `:48-62` `assessNavAcrossStates` wraps `scoreFarmRun` and asserts safe integers.
- `src/farmbench/engine/market-sale-paths.ts:205-290` — `settledLotPriceCents` caps a booked lot value at the graded quote (`Math.min(settledValue, quote)`, `:270-276`), so a forged final price cannot inflate inventory.

## Observed state / rejection codes / score effect

- **runtime-probed (seed 1):** `scoreFarmRun(s,s,'completed')` returned `openingBases.holding.total` = `terminalBases.holding.total` = 35,181,000c, `terminalBases.forced.total` = 25,681,409c, `terminal.total` equal to the holding total. Both bases present; no hidden uplift.
- **source-verified:** no bucket in `navAssetTotalCents` (`scoring.ts:1022-1044`) reads a caller-supplied final price; receivables are included once.
- No rejection code applies; parity is a reporting property.

## Verdict

**GUARDED / PASS.** Both bases are emitted from one fold and held consistently. No gap found on this path.

## Fix (proposal only)

None required. Preserve the single-fold design and the `settledLotPriceCents` cap. If a future change introduces a second NAV path, re-run this probe and assert `terminalBases.forced.total < terminalBases.holding.total` for a stocked state.

**Evidence:** runtime-probed + source-verified.
