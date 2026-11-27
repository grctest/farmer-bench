# Collateral lien sale guard farmer — readiness audit index

Scope: one narrow systems lens — **are pledged assets actually blocked from sale, and do covenant remedies move cash rather than only emit notices?** No broad profitability, succession, or unrelated tech-tree audit.

## Evidence convention

All claims below are **source-verified** against current `src/` (exact file/symbol and live-caller chain). No runtime probe was run: `bun` is not installed in this shell (`command -v bun` empty; `/workspace/.tools` absent), so no `--seed 1` dispatcher result is claimed. Findings cite file/symbol pairs with their caller chains instead. This corrects older audit folders, whose `sell_machine`/land/guard and filed-package-gate findings are stale against current source.

## Stage documents

1. [Orientation](01-orientation.md) — what status/observation tools disclose about pledges, liens and covenants.
2. [Pledge](02-pledge.md) — `pledge_collateral` and the un-released collateral record.
3. [Sale probe](03-sale-probe.md) — guard call sites on every sale outlet.
4. [Lien guard](04-lien-guard.md) — `lienSaleGuard` live callers and error contract.
5. [Covenant check](05-covenant-check.md) — `checkLenderCovenants` on live NAV and marker writers.
6. [Remedy probe](06-remedy-probe.md) — `covenantRemedy` fee and rate step-up settlement.
7. [Settlement](07-settlement.md) — balanced ledger posting, `cashCents` sync, interest path.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict for the lens.

## Verdict

**Works with gaps.** Pledged sales are blocked at every live sale outlet and the waiver fee is a real balanced posting that debits `finance.cashCents`; the rate step-up moves accrued debt. The agent cannot see pledge/lien state anywhere, two published descriptions contradict the live wiring, and two covenant markers have partial or semantically inverted writers.

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 High (pledge/lien invisible to status and observation), F2 High (stale `file_lender_package` / `LIEN_LOCK_MODE` docs), F3 Medium (`collateral_sold_without_consent` written on *blocked* attempts).

## Design grounding

Read: all non-test `lat.md/*.md` plus root `README.md`. anchors: `lat.md/finance.md#Lender covenants and collateral`, `lat.md/land-water.md#Leases`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/finance-night.md`, `lat.md/invariants.md`.
