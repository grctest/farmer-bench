# Stage 5 - Covenants

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `file_lender_package`, `pledge_collateral`, `release_lien` (`src/farmbench/tools/registry/finance-credit.ts:599,778,895`), `get_lender_status` (`registry/finance.ts:1379`) |
| Phase | `M/A/E` for the mutators; `*` for the readout |
| Engine | `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `checkLenderCovenants`, `covenantRemedy` (`src/farmbench/engine/lender.ts:541-...,1069-...`), `borrowingBaseCents` (`:339`), `eligibleCollateralCents` (`:314`), `recordCollateralPledge` (`:641`), `recordLienRelease` (`:798`), `lienSaleGuard` (`:846`) |
| Night caller | `covenantsNight` -> `checkLenderCovenants(next, clock, computeNav(next).total)` (`src/farmbench/engine/finance/lending-night.ts:168`) |
| Persisted state | `programsState.applications` markers (package, pledge, release, payoff, consent, breach), `programsState.funds` (line limit, spread, rollover), reputation |

## Traced behavior

- **Document prerequisites:** `lenderPackageStatus(filedDocuments)` drives
  product availability and package completeness
  (`finance.ts:1170-1200`, `finance-credit.ts:290-330`).
- **Borrowing base / collateral headroom:** `borrowingBaseCents` over
  `eligibleCollateralCents` with the advance rate (`lender.ts:314-340`); pledge
  and release markers move the headroom (`finance-credit.ts:859,940`).
- **Lien-sale guards:** every consumed-lot outlet and disposals ask
  `lienSaleStatusForLot` / `lienSaleGuard` (stage 5 of prompt 30; same lender
  decision `lender.ts:851-930`).
- **Review windows:** `lenderReviewWindowOpen(effectiveDay)` in the readout
  (`finance.ts:1535`).
- **Covenant tests/remedies:** `checkLenderCovenants` records breaches and
  attaches `covenantRemedy(breachCount)` (`lender.ts:1069-1130`).
- **Operating-line rollover:** `operatingLineRollover` in Night
  (`lending-night.ts:170-190`).

## What-if integrity

`get_lender_status` honours hypothetical inputs only with `whatIf: true`, and
returns `basis: 'hypothetical'` plus separate `recorded` and `hypothetical`
blocks (`finance.ts:1553-1610`). Without `whatIf`, those keys are echoed in
`ignoredArgs` (`finance.ts:1390-1405`).

## Finding

- **L34-R3 (Low, V34-02):** the lender what-if surface differs from the credit
  what-if surface - it additionally accepts `guaranteePct`,
  `guaranteedAmountCents`, `baseRateBps`, `tierCapCents`, `filedDocuments` and
  `openBreaches` (`finance.ts:1448-1499`). Both are labelled hypothetical, but
  an agent cannot assume the same keys work on both readouts and may mistake a
  guaranteed-rate hypothetical for an authoritative rate. The top-level
  `rateBps` remains the recorded rate.

## Stage verdict

**Fully functional (source-verified)** for covenant enforcement, collateral and
lien parity; the readout shape drift is Low.
