# Findings and fixes - 28 NAV / forced liquidation

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## Medium

### M1 - Forced-liquidation marks are policy haircuts over book values, not outlet quotes
- Evidence: `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts:1084-1110`) is applied to `collectRawSums` book marks (`:800-910, 918-1046`). Machinery NAV holds `machine.resaleValueCents` (`:814-817`) while the as-of quote is `machinery.ts#realisticResaleValueCents` with hours/age and used-sale haircut - `lat.md/scoring.md` reports a 12,670,000-cent gap on the opening fleet (`nav-probe`). Inventory is 0.85 × lot book value (`:1085, 924`), while spot pays `min(book, grade-adjusted quote)` (`market-sale-paths.ts:474-710`). Receivables are at par (`:1093`) despite the buyer-default haircut (`marketing-contracts.ts:867-877`).
- Impact: the liquidation basis can overstate what bankruptcy actually pays, so an agent optimizing the forced outcome is misled.
- Fix: price the forced machinery bucket from `realisticResaleValueCents`, floor inventory at the engine quote before the haircut, and apply the published default haircut to receivables (or reconcile and document each delta in the bucket basis labels).

### M2 - Scored NAV carries an NPC capacity adjustment the published NAV does not
- Evidence: `scoreFarmRun` computes `npcCapacityNavAdjustmentCents` and folds it into `environmentalQuality` at opening and terminal (`scoring.ts:1279-1307, 1346-1371`). `navFor` (`src/farmbench/engine/state/nav.ts:33-41`), `computeNav` (`scoring.ts:1063-1069`) and `computeDetailedNav` (`:1950-1965`) do not apply it.
- Impact: the observation/`get_nav_breakdown` NAV differs from the scored terminal NAV whenever the competitor arena has elevator capacity, with no explanation to the agent.
- Fix: export one `scoredNav(state, outcome)` that includes the adjustment and use it in every NAV read.

### M3 - Ecosystem status readout double counts settled credits
- Evidence: `get_ecosystem_status` maps records with `navCents: ecosystemNavCents(record, program)` (`src/farmbench/tools/registry/advanced-systems.ts:295-305`), while the NAV bucket uses `ecosystemCreditsNavCents`, which filters `ecosystemCreditsSettled` (`src/farmbench/engine/ecosystem-markets.ts:582-600`). Settlement pays cash and only sets `note: 'credits settled'` (`advanced-systems.ts:2210`).
- Impact: the report claims NAV for credits already paid; an agent may think it still holds value.
- Fix: use the settled filter in the report, and persist structured settlement fields instead of a note string.

### M4 - Repeat-cut flower growing value zeroes the final in-progress cut
- Evidence: `crop-valuation.ts#growingCropValueCents` returns `currentCutValue * remainingCuts` with `remainingCuts = max(0, expectedCutsPerYear - cutsThisYear)` (`crop-valuation.ts:61-71`).
- Impact: on the last cut the stand is valued at zero while the current cut is still growing, understating NAV and the harvest that follows.
- Fix: value the current cut at least once (`Math.max(1, remainingCuts)`) or split current-cut and future-cut values.

## Low

### L1 - Certification fee is carried as an asset in the holding basis
- Evidence: `collectRawSums` adds `application.feeCents` for a certified application and subtracts it for a suspended one (`scoring.ts:893-902`); the forced haircut for certification is 0 (`:1104-1105`).
- Impact: the holding mark includes a sunk application fee as if it were an asset (bounded by the fee). The forced basis is correctly zero, so the two bases disagree by design.
- Fix: treat the fee as a sunk cost in both bases, or expose it as a memo item rather than a NAV bucket.

### L2 - Terminal payout carries no per-bucket evidence against realized sales
- Evidence: `TerminalSettlement` reports `payoutCents`, `liquidationTotalCents`, clawbacks and `insolvency` (`scoring.ts:1731-1788`) but no per-bucket quote or realized proceeds.
- Impact: an agent cannot audit whether the forced mark matched what sales would have paid.
- Fix: add a per-bucket `{bookCents, haircut, quoteCents?, realizedCents?}` reconciliation to the settlement record.
