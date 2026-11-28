# Collateral lien sale guard — readiness audit index

Scope: **pledged assets cannot be sold; covenant remedies change cash rather than only emitting notices**, through the public tool surface of a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, with the live-caller chain named.
- **[runtime-probed]** — helper executed under Node 26 `--experimental-strip-types` at seed `1`; command + output recorded in the stage doc.
- **[committed-artifact]** — `git blame`/commit id establishing when a gap was closed.
- No full dispatcher 365-day run: `bun` is unavailable, so no end-to-end `--seed 1` ledger transcript is claimed. Helper-level probes stand in where possible.

## Stage documents

1. [Orientation](01-orientation.md) — pledge/lien disclosure on `get_lender_status` and `buildObservation`.
2. [Pledge](02-pledge.md) — `pledge_collateral` → `COLLATERAL_PLEDGE_PREFIX` marker.
3. [Sale probe](03-sale-probe.md) — market sale blocked at the handler.
4. [Lien guard](04-lien-guard.md) — `lienSaleGuard` live callers; guard vs notice.
5. [Covenant check](05-covenant-check.md) — `checkLenderCovenants` on live NAV.
6. [Remedy probe](06-remedy-probe.md) — `covenantRemedy`/waiver fee and cure day.
7. [Settlement](07-settlement.md) — `postLedgerEntry`, cash debit, rate step-up.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked, with exact symbol fixes and now-fixed items.

## Verdict

**Mostly functional.** Sales of pledged, unreleased assets are blocked at 14 live handler sites, and covenant breaches debit real cash through a balanced `postLedgerEntry`. The originally reported "no pledge/lien disclosure" and "filing required to enable enforcement" gaps are **now fixed** in commits `d65e9624`/`b22a8a34`. Six lower-tier gaps remain: the blocked-sale attempt writes a false "sold without consent" breach marker, `capex_cap` only observes machinery purchases, the cure-by day equals the check day, the waiver key allows one fee per year, the step-up is debt-side only, and `Infinity` covenant observations serialize to `null`.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/finance.md#Lender covenants and collateral`, `lat.md/land-water.md#Leases`, `lat.md/marketing-channels.md#Ecosystem markets`.
