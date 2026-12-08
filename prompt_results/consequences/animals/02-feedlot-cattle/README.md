# Consequence audit — feedlot cattle

Scope: the `feedlot` enterprise (alias `beef_feedlot`) and only the shared systems that
couple to it (ration/water, pen/manure, disease/treatment, processor queue, sale gate,
ledger/NAV).

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2, 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd (individual gets a full feedlot table) |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for carry-over) |

Runtime is **not re-probed**; no fixed-seed dispatcher probe was authorized.

## Evidence classes

source-verified (in source with file:line), committed-artifact (`lat.md` design text),
runtime-probed (none), historical (prior-audit only).

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

- **Technical support: Partial.** Ration evaluation, bunk/water sizing, pen condition,
  manure accrual, disease/treatment/withdrawal, the authoritative sale gate and the
  processor slot ledger are implemented and wired. Some consequences are advisory,
  opt-in, or disclosed rather than enforced.
- **Economic result: Partial.** Carcass grade is state-derived and discounts sick/thin
  pens (`livestock-processing.ts:296-330`); processor capacity is a persisted slot
  ledger (`:180-243`). But no feedlot herd is seeded at opening, so a herd must be
  bought first, and the disposal-compounding seam does not match its documented
  opt-in contract.

## Enhancement pass

Re-verified the 2 findings against current source: 1 confirmed (F-01), 1 corrected
(F-02, incomplete scope), 0 invalidated, 0 new. The verdict is unchanged. F-01 is the
same shared disposal-compounding fix as `01-beef-cow-calf` and
`03-dairy-cow-and-milk` F-01; the canonical owner is `finance/lifecycle-night.ts`, and
the beef report carries the two additional settlement defects (NEW-01/NEW-02) in the
same function.

## Coverage caveats

- Opening `LIVESTOCK` is only layer `H-001` (`scenario.ts:228-242`); a feedlot herd must be
  bought via `buy_livestock` and its generated `herd.id` read from state.
- Catalog id is `feedlot`; `beef_feedlot` is an audit alias only.
- Manure facility anchors `facility_beef_confinement_barn` and `facility_beef_open_lot`
  exist in `catalog/data/animals/animals.json:230-253`.
- Growth projections are advisory, not settlement authorities.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
