# Findings and fixes — nav-forced-liquidation-farmer

Re-derived 2026-12-29 from the current tree for
`prompts/sales-prompts/28-nav-forced-liquidation-farmer.md`.

Evidence classes: `source-verified` (symbol + live-caller chain) and
`runtime-probed` (fixed-seed `--seed 1` dispatcher probes).

## Severity-ranked findings

### F1 — HIGH — forced-liquidation haircuts are scoring-only, never applied to sales

- **Where:** `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`
  (line 1163), `#forcedLiquidationNav` (1358), `#assembleNav`/`#navCore`.
- **Caller chain:** `FORCED_LIQUIDATION_HAIRCUTS` is referenced only inside
  `src/farmbench/engine/scoring.ts`. No sale path
  (`sell_spot`, `sell_direct`, `settle_elevator`, `sell_machine`,
  `sell_structure`, `sell_land`, `sell_product`) reads it.
- **Evidence:** seed-1 probe: 100 bu corn booked at 50,000c sold through
  `sell_spot` for 45,885c; forced mark would be 42,500c. Whole-state holding
  22,137,700c vs forced 17,385,550c. `settledLotPriceCents`
  (`market-sale-paths.ts:645`) caps at `min(book, gradeAdjustedMarketQuote)`,
  independent of the haircut table.
- **Impact:** the forced basis cannot be used to check "what a sale realizes";
  book→realized value is not governed by the published haircut. This is the
  prompt's suspected dead/advisory seam.
- **Fix:** either (a) treat the forced table as an explicit hypothetical
  settlement mark and document that no sale path applies it (add a doc note
  and a `NAV_BUCKET_BASES` note), or (b) route liquidation-mode sales through
  a shared `realizedLiquidationPriceCents(book, bucket, quote)` helper that
  takes `min(quote, book × haircut[bucket])` so real proceeds match the forced
  basis. Option (b) needs a regression test asserting a forced-basis sale
  realizes exactly the forced bucket mark.

### F2 — HIGH — three public NAV surfaces disagree for the same state

- **Where:** `src/farmbench/tools/registry/observability.ts#get_nav_breakdown`
  (1591), `src/farmbench/tools/registry/finance.ts#get_insolvency_status`
  (1862), `src/farmbench/engine/observe.ts#buildObservation` (6060),
  `src/farmbench/engine/state/nav.ts#terminalNavCents`.
- **Root causes:**
  1. `environmentalQualityBreakdown(state, openingState)` prices the herd
     delta against `openingState`; `computeNav(state)` omits it while
     `scoreFarmRun` passes `openingState = terminalState`.
  2. `get_nav_breakdown` folds in the NPC occupancy adjustment; the others
     either don't or use a different base.
- **Evidence (seed 1, day 1):** `get_nav_breakdown` holding = 22,102,280c;
  `get_insolvency_status.navCents` = 22,137,700c; `get_observation.finance.navCents`
  = 22,143,014c. `computeNav(state)` = 22,137,700 vs
  `computeNav(state, undefined, state)` = 22,178,500 (40,800c environmental
  quality delta). Spread across public surfaces: 40,734c.
- **Fix:** publish one `navSnapshot(state, openingState?)` in
  `engine/state/nav.ts` returning `{ holding, forced, totalCents }` with the
  occupancy adjustment and opening-state rule applied exactly once, and call
  it from all three read surfaces.

### F3 — HIGH — terminal settlement posting is computed but never applied

- **Where:** `src/farmbench/season/attempt.ts#terminalSettlementPosting` (198),
  `#executeAttempt` call (639), manifest field (657);
  `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (1825).
- **Caller chain:** `terminalSettlementPosting` builds `ledgerEntries`
  (`cash` debit / `capital_gains` credit) and `cashAfterCents` but does not
  call `postLedgerEntry` and does not mutate `state`. The only store is the
  attempt manifest's `terminalSettlement` field; no code in `src/` reads that
  field (grep).
- **Evidence:** seed-1 `get_insolvency_status` returns `payoutCents: 0`,
  `advisoryOnly: true`; the settlement object exists only as a manifest
  record.
- **Impact:** a bankrupt farm is scored on the forced mark, but the payout
  never reaches cash or the ledger, so the "settlement" is auditable but not
  real.
- **Fix:** in `terminalSettlementPosting`, after computing a positive payout,
  apply the balanced entries to `state.ledger` and `state.finance.cashCents`
  (or call a new `applyTerminalSettlement(state, settlement)` writer) and
  return the mutated state; keep the manifest field for audit. Add a test
  that a bankrupt terminal state's `cashCents` increases by `payoutCents`.

### F4 — MEDIUM — observation omits NAV buckets, forced basis and rankability

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` (5509) and the
  `finance` block at 6040–6065.
- **Evidence (seed 1):** `get_observation` has only `navBasis: "holding"` and
  `finance.navCents: 22143014`; no components/book buckets, no forced total,
  no haircut gap, no rankable flag. `get_season_manifest` exposes rankability
  only at season level.
- **Fix:** project a bounded `nav: { holdingCents, forcedCents, basis,
  haircutGapCents }` and `rankability: { rankable, outcome }` into
  `buildObservation`, sourced from the same `navSnapshot` as F2 so the
  observation cannot disagree with `get_nav_breakdown`.

### F5 — MEDIUM — `get_insolvency_status` is advisory-only and uses a third NAV

- **Where:** `src/farmbench/tools/registry/finance.ts#get_insolvency_status`
  (1862).
- **Evidence (seed 1):** returns `advisoryOnly: true`, `payoutCents: 0`,
  `navCents: 22137700` (plain `computeNav`, no occupancy adjustment).
- **Impact:** the agent can read a solvency figure that disagrees with the
  canonical NAV and a payout that is always 0 while solvent; it is a
  notice-only surface for the liquidation basis.
- **Fix:** read the F2 `navSnapshot` and compute `payoutCents` from
  `terminalSettlementPayout` on the canonical state (keeping `advisoryOnly`
  only for the "not bankrupt" case), so the readout matches F1/F2.

### F6 — MEDIUM — forced ecosystem credit haircut (0.5) contradicts settlement

- **Where:** `src/farmbench/engine/scoring.ts:1181` (`ecosystemCredits: 0.5`),
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (1085) and
  `#ecosystemSettlementCents` (532), `tools/registry/advanced-systems.ts#settle_ecosystem_credits`
  (2398).
- **Evidence:** the holding mark and the settlement payment both equal
  `ecosystemCreditPaymentCents`; the forced basis halves it. Settling a
  verified record pays 100% cash, so the forced NAV understates the realized
  cash by 50% and increases on settlement.
- **Fix:** set the forced ecosystem haircut to 1 (like receivables) or price
  the forced mark from the record's persisted settlement quote
  (`record.settlementQuoteCents`), then assert holding≈settlement in a
  regression test.

### F7 — LOW — `RANKABLE_OUTCOMES` has no engine caller

- **Where:** `src/farmbench/runner/rankability.ts:22`; the ranking predicate
  uses the private `RANKABLE_OUTCOME_SET` via `isRankableOutcome`.
  `RANKABLE_OUTCOMES` is re-exported by `src/farmbench/public/ops-runner.ts:147`
  for public compatibility only.
- **Fix:** if a public read view is intended, keep it; otherwise mark it as a
  compatibility export in the `lat.md` reference. Not a functional defect —
  recorded for completeness.

## Probe log (seed 1)

```
# get_nav_breakdown
holding.totalCents = 22,102,280   forced.totalCents = 17,357,733
reconciliation.balanced = true    differenceCents = 0
basisLabels present for every bucket

# get_insolvency_status
{ insolvent: false, reason: null, navCents: 22,137,700, payoutCents: 0, advisoryOnly: true }

# get_observation
finance.navCents = 22,143,014     navBasis = "holding"
(no nav components / forced / rankability keys)

# sell_spot (100 bu corn, book 50,000c, engine quote)
code = OK  cashDelta = 45,885c   forced mark = 42,500c

# sell_spot with priceCentsPerUnit (caller pricing)
code = INVALID_SALE
rejectionCode = CALLER_PRICING_IGNORED  ignoredArgs = ["priceCentsPerUnit"]

# growing / perennial
growingCropValueCents(10ac) = 450,000c
40ac stand: holding 1,800,000c → forced 1,530,000c (0.85×)
perennialStandValueCents(10ac, y0) = 2,000,000c
40ac perennial: holding 8,000,000c → forced 6,800,000c (0.85×)

# rankable outcomes
RANKABLE_OUTCOMES = ["completed", "bankrupt"]
```

## Blocker

The fixed-seed **365-day** year could not be completed in this environment:
`farmbench run --seed 1 --driver scripted_farm_year` timed out at 180s and a
direct 1,460-phase `endPhase` loop timed out at 150s. All runtime evidence above
is from fixed-seed day-1 dispatcher probes plus source-verified caller chains.

## Implementation status (2026-12-31)

All findings F1–F7 are **implemented and verified**. Nothing is left as a
follow-up. The day-1 probe blocker above is unchanged and does not gate any
finding: each fix is exercised by a focused regression test.

### F1 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:**
  - `src/farmbench/engine/liquidation-haircuts.ts` (new): `FORCED_LIQUIDATION_HAIRCUTS`, `NavHaircutBucket`, `ForcedLiquidationRealization`, `forcedLiquidationRealization`.
  - `src/farmbench/engine/scoring.ts`: re-exports the shared haircut table.
  - `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`: accepts `liquidation` / `liquidationBucket` and caps the payable at `min(quote, round(book × haircut))`, returning `forcedLiquidation`.
  - `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot`, `market-channels.ts#sell_direct`, `markets.ts#sell_product`: accept `liquidation: true` and echo the `forcedLiquidation` breakdown.
  - `src/farmbench/tools/input-schema-fallbacks.ts`: `liquidation` is a declared boolean on those sale tools.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` — a 100 bu corn lot booked at 50,000c sold through `sell_spot` with `liquidation: true` realizes exactly 42,500c (0.85× book), while the same lot without liquidation realizes 45,080c; the shared helper test asserts `min(45,885, 42,500) = 42,500` and `haircutCents = 3,385`.
- **Intentional behavior change:** `liquidation: true` is a opt-in sale mode on `sell_spot`, `sell_direct` and `sell_product`; ordinary sales keep the engine quote. Note `settle_elevator` and non-inventory asset sales (`sell_machine`, `sell_structure`, `sell_land`) still price from their own quotes — those buckets are separate from the inventory-lot path implemented here.

### F2 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/state/nav.ts#navSnapshot` (new canonical `{basis, holding, forced, holdingCents, forcedCents, totalCents, haircutGapCents}`); called from `tools/registry/observability.ts#get_nav_breakdown`, `tools/registry/finance.ts#get_insolvency_status`, `engine/observe.ts#buildObservation` and `engine/facade.ts#computeNavSnapshot`.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts `get_nav_breakdown.holding.totalCents === get_insolvency_status.navCents === buildObservation().finance.navCents === navSnapshot(state).totalCents` on seed 1 (22,143,014c). The spread of 40,734c recorded in the audit is gone.
- **Intentional behavior change:** public read surfaces now use the same-state (`openingState = state`) fold as `scoreFarmRun`, so the holding total includes the 40,800c same-state herd delta and applies the pooled-occupancy adjustment exactly once.

### F3 — HIGH — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/season/attempt.ts#applyTerminalSettlement` (new, posts the balanced `cash`/`capital_gains` ledger entry and credits cash, idempotent per terminal tick via `onceKey`); wired in `executeAttemptInner` right after `terminalSettlementPosting` on the forced basis.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts a forced posting raises `finance.cashCents` by `payoutCents`, adds exactly one balanced ledger posting (`assertLedgerBalanced`), and re-applying the same posting is a no-op. `tests/unit/engine/terminal-settlement-wiring.test.ts` still passes.
- **Intentional behavior change:** `executeAttemptInner` now mutates the terminal state (`session.run`) with the applied payout before sealing the manifest; the manifest's `terminalSettlement` audit object is preserved.

### F4 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe.ts` (`Observation.nav`, `Observation.rankability`, `buildObservation`) sourced from `navSnapshot`.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts the observation publishes `nav: {basis, holdingCents, forcedCents, haircutGapCents}` and `rankability: {outcome: 'completed', rankable: true}`, matching the canonical snapshot.

### F5 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/finance.ts#get_insolvency_status` now reports `navSnapshot(state).totalCents`, computes `payoutCents` from `terminalSettlementPayout`, and sets `advisoryOnly = (reason === null)`.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts `payoutCents === terminalSettlementPayout(...).payoutCents`, `advisoryOnly: true` while solvent, and `advisoryOnly: false` with the forced NAV when a defaulted loan marks the state bankrupt.

### F6 — MEDIUM — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/liquidation-haircuts.ts` (`ecosystemCredits: 1`, `ecosystemCreditsNavCents: 1`); `lat.md/design-decisions.md` updated from 0.5 to par.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts a verified 100,000c credit has equal holding and forced NAV (equalling the 100,000c settlement quote).

### F7 — LOW — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols:** canonical policy moved to `src/farmbench/engine/scoring.ts#RANKABLE_OUTCOME_LIST` / `#isRankableOutcome` (so `buildObservation` and the ranking predicate share one authority); `src/farmbench/runner/rankability.ts` re-exports it and keeps `RANKABLE_OUTCOMES` as the documented copy-safe compatibility view; `lat.md/scoring.md` updated.
- **Test/evidence:** `tests/unit/engine/nav-liquidation-sales.test.ts` asserts the compatibility view equals the engine predicate; `tests/unit/runner/rankability-min-sample.test.ts` (mutating the view cannot change the policy) still passes.

### Golden / reference comparability

Per the implementation instructions, golden and reference artifacts were **not**
regenerated. Two intentional NAV changes can move frozen forced-basis values:

- verified ecosystem credits now carry 1.0 instead of 0.5 in the forced basis;
- read surfaces apply the same-state `openingState` fold (40,800c herd delta on
  seed 1) once and the occupancy adjustment once.

Completed-run manifests (`navBasis: 'holding'`) remain comparable unless the
state holds open verified ecosystem credits or score snapshots embed the
forced basis (`terminalBases.forced`). Re-run `bun run golden:update` and
`bun run reference:year` when the release process allows it.

