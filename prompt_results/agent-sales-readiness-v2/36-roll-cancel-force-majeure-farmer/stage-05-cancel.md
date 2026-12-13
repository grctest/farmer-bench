# Stage 5 - Cancel

**Question:** does `cancel_forward_contract` apply a spot buyback price and cancellation penalty?

**Answer:** yes. The buyback is engine spot plus the published adder, and the fee is posted separately.

## What works (source-verified)

- `cancel_forward_contract` is registered (`src/farmbench/tools/registry/advanced-systems.ts:1653-1822`), phase `*`, and validates the contract is open and a spot quote exists (`:1662-1687`).
- `contractCancelOutcome` (`src/farmbench/engine/marketing-contracts.ts:1588-1641`) computes:
  - `buybackCents = quantity × (spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT)` (`:1626-1629`);
  - `feeCents` from the published cancellation band (caller override only inside the band) (`:1605-1625`);
  - `netCents = contracted − buyback − fee` (`:1630-1637`).
- The tool splits the net into the spread leg (`net + fee`) and the fee leg, posting each to the ledger, so the published fee is separately reconcilable (`advanced-systems.ts:1719-1775`). It refuses if cash cannot cover a negative net (`:1709-1718`) and writes the `cancelled` status with a notice (`:1776-1818`).
- The checked-in test `tests/unit/engine/enh-slice-09b.test.ts:370-430` asserts `cashDelta === netCents` and separate fee/settlement postings (read, not run).

## What is broken or missing for an agent

- **The buyback is priced against the stored price for every variant (R36-02 family).** `contractCancelOutcome` takes `contract.priceCentsPerUnit` as the contract price (`advanced-systems.ts:1697`). For a basis contract, settlement would pay `deliverySpot + storedBasis` (`marketing-contracts.ts:1129-1130`), but the cancel prices against the signing-day spot stored in `priceCentsPerUnit`. A cancel can therefore show a gain or loss the contract would never have realized.
- **A cancel with `netCents >= 0` and `spreadCents < 0` is impossible by construction, but the two-leg split means a positive net can still post a cash *cost* on the fee leg; the result data reports both legs, so it is observable, not hidden.**

**Fix:** resolve the variant's economic price (locked/spot+spread/floor) before the cancel, and pass that to `contractCancelOutcome`; keep the two-leg posting.

## Evidence

- Source symbols: `cancel_forward_contract`, `contractCancelOutcome`, `cancelledForwardTerms`.
- Live-caller chain: dispatcher -> `cancel_forward_contract` (`advanced-systems.ts:1653`) -> `contractCancelOutcome` (`:1695`) -> ledger (`:1723-1775`) -> contract write (`:1787-1811`).
- No dispatcher probe was run.
