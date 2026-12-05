# Fuel-logistics farmer — audit (prompt 82)

Source-only audit of the narrow fuel-quartermaster loop over a 365-day season.
Runtime was **not re-probed** (no tests, dispatcher probe, or provider run);
every material claim is labelled.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partial** — the exposed → reachable → executed → settled
  chain is live for yard delivery, machine refuel, burn, dry-pause, and
  morning delivery, but burn pricing diverges from purchase pricing (F1, High)
  and active rationing is bypassed at order time (F2, High).
- **Economic viability: Not verifiable** from this audit. Bulk tiers exist at
  purchase, but the ledger burn price does not reflect them (F1), and no
  fixed-seed persona run was executed. The committed reference driver is
  unprofitable on seeds 1–3 (`README.md`), which is generic-driver evidence,
  not persona evidence (**committed-artifact**).

## Index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial |
| 2 | [02-bulk-tiers-and-purchase.md](02-bulk-tiers-and-purchase.md) | Partial |
| 3 | [03-yard-and-machine-reserves.md](03-yard-and-machine-reserves.md) | Partial |
| 4 | [04-delivery.md](04-delivery.md) | Functional (source-level) |
| 5 | [05-burn-accounting.md](05-burn-accounting.md) | Partial |
| 6 | [06-shock-cover.md](06-shock-cover.md) | Partial |
| 7 | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Not verifiable (runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method/symbol checks: [verification.md](verification.md)

## Evidence basis

- Seed/ruleset/horizon: none probed. Single-ruleset mode per `README.md`
  (**committed-artifact**). Horizon reasoning is 365-day source arithmetic.
- Prior-audit notes in prompt §"Current implementation notes" were treated as
  leads and re-checked at current symbol owners. F1/F2/F3 from that note were
  re-derived below; F3 is reframed (see findings).
