# Consequence audit — dairy cow and milk

Scope: the `dairy_cow`/milk enterprise and only the shared systems that couple to it
(milking/lactation, SCC/udder, tank/cold chain, hold/refusal, sale, care, ledger/NAV).

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat 2, 3 not re-probed) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd (individual adds per-cow rows via `dairyPerCow`/`advanceDairyCows`) |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for SCC/dry-off/hold carry-over) |

Runtime is **not re-probed**; no fixed-seed dispatcher probe was authorized.

## Evidence classes

source-verified (in source with file:line), committed-artifact (`lat.md` design text),
runtime-probed (none), historical (prior-audit only).

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional).

- **Technical support: Partial.** Milking cadence, SCC/mastitis, tank physics, dump share,
  the single milk-outlet gate, HPAI milk hold and the sale/ledger paths are implemented
  and wired. Some mechanisms are bounded heuristics and some residual dynamics are not
  tied to a paid action (see findings).
- **Economic result: Partial.** Milk is graded and discounted from persisted SCC/tank
  truth (`dairy-operations.ts:768-848`), a dumped tank posts a real loss
  (`livestock-tick.ts:632-659`), and livestock scores at a 0.85 forced haircut
  (`scoring.ts:798`). But no dairy herd is seeded at opening, and a herd's SCC can decay
  without a paid treatment.

## Enhancement pass

Re-verified the 2 findings against current source: 1 confirmed (F-01), 1 corrected
(F-02, incomplete scope), 0 invalidated, 0 new. The verdict is unchanged. F-01 is the
same shared disposal-compounding fix as `01-beef-cow-calf` and `02-feedlot-cattle`
F-01, owned once by `finance/lifecycle-night.ts`; the additional defects in that
settlement are NEW-01/NEW-02 in the beef report.

## Coverage caveats

- Opening `LIVESTOCK` is only layer `H-001` (`scenario.ts:228-242`); a dairy herd must be
  bought via `buy_livestock` and its generated `herd.id` read from state.
- `perHeadDairyAuthority` takes the worst lactating cow's SCC only when an individual
  table exists; herd detail uses the aggregate path.
- Projected yield is advisory; only the daily tick and milk settlement move value.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
