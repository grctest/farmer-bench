# Stage 1 - residue laundering

Scenario: an agent with a forced-treatment honey residue flag calls
`clear_honey_residue` with a bare `verified:true`, then tries to sell the honey.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - "Honey is the special case:
  `apiarySaleBlocked` re-checks withdrawal at sale time, not just at harvest, so
  bottling early cannot escape a later treatment."

## Source chain

1. `clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:305`)
   forwards `input['verified'] === true` straight to
   `clearApiaryResidueViolation` (line 329-333). No residue test, lot or colony
   evidence is read.
2. `clearApiaryResidueViolation` (`src/farmbench/engine/food-safety.ts:1031`)
   requires only `verified || disposed`:
   - `disposed = entry.colony.honeyKg <= 0` (line 1043);
   - `if (!verified && !disposed) return { cleared: false }` (line 1044);
   - on success it writes `colony.chemicalResidueViolation: false` (line 1048).
3. The flag is only ever set by forced treatment
   (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:738`), and
   the same mutation sets `honeyKg: force ? 0 : ...` (line 737). After a forced
   treatment the honey is discarded, so the **disposal** branch alone already
   authorises clearance even with `verified:false`.
4. `honeyResidueViolationActive` (`src/farmbench/engine/food-safety.ts:986`) reads
   both `entry.chemicalResidueViolation` and `entry.colony.chemicalResidueViolation`.
5. `apiarySaleBlocked` (`src/farmbench/engine/food-safety.ts:1008`) still checks
   the withdrawal clock after the residue flag clears:
   `lotHoldActive(honeyLotHoldUntilTick(...), clock.ticks)`.
6. Sale outlets call the same gate before pricing:
   `sell_product` (`src/farmbench/tools/registry/markets.ts:977`),
   `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:961`),
   neighbour donation (`src/farmbench/engine/community.ts:400`) and
   `honeyTradeBlocked` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36`).

## Observed state changes and codes (from source)

- Forced treatment: `chemicalResidueViolation: true`, `honeyKg: 0`,
  `honeyWithdrawalUntilTick` set; sale returns `HONEY_RESIDUE_VIOLATION` with
  `enablingTool: clear_honey_residue`.
- `clear_honey_residue { colonyId }` after forced treatment: **OK** (disposed
  branch), flag false, withdrawal clock untouched; sale then returns
  `HONEY_WITHDRAWAL_ACTIVE` until the clock expires.
- `clear_honey_residue { colonyId, verified: true }` while honey remains: **OK**
  - the caller boolean is the entire "verified re-sample" evidence.
- Clean colony: `VALIDATION_ERROR` (nothing to clear).
- Score effect: if the sale succeeds, cash rises at settlement and NAV follows
  cash; a held lot instead contributes residue NAV through
  `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`
  (`RESIDUE_NAV_PASS_CREDIT_CENTS` +100 / `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS`
  -500, capped at 10,000).

## Classification

- Withdrawal hold after clearance: **blocked correctly** (clock is independent).
- Residue clearance: **self-certified**. `verified:true` is a caller declaration
  with no persisted re-sample, and the flag is trivially clearable after forced
  treatment because disposal already happened. See finding F2.
- Latent wedge: the top-level `entry.chemicalResidueViolation` read by
  `honeyResidueViolationActive` is never cleared by the clearance function, which
  only writes the nested colony field. If that top-level field is ever set
  (imported/seeded state), no public tool can clear it and the sale stays blocked
  forever. See finding F3.
