# 105 — Three-enterprise shared-capacity farmer

Audit method: source-first read/grep only (no bash, tests, or providers). Runtime **not re-probed**.

- Persona (recorded, not executed): seed `7`, single baseline ruleset, standard opening, 365-day horizon. Contending enterprises chosen: **dairy (livestock), greenhouse (protected cultivation/structures), apiary (bees)** — sharing crew hands, machine/fleet hours, and the generator/cooler-class automation assets. (Dairy+greenhouse+apiary is the prompt's example trio; all three map to distinct `activeDomains` entries: livestock, storage, apiary/bees.)
- Evidence: **source-verified** = traced in `src/`; **committed-artifact** = README/CHANGELOG; **runtime-probed** = none.

## Verdict

| Axis | Verdict |
|---|---|
| Technical | **Mostly functional.** One state-derived capacity pool, deterministic priority+fairness arbitration with queue/resume, once-per-night shared-asset wear, and single-count NAV buckets all verified. Sole open item is the prompted cost-allocation gap (F105-01, Medium). |
| Economic | **Not established.** Farm-level NAV/cash are correct in aggregate, but per-enterprise margins cannot be computed from persisted postings (F105-01), and no 365-day runtime was executed. Reference driver unprofitable on seeds 1–3 (README, committed-artifact) — not evidence about this trio. |

## Index

- [01 Activation](01-activation.md) — Pass
- [02 Shared capacity](02-shared-capacity.md) — Pass
- [03 Arbitration](03-arbitration.md) — Pass
- [04 Shared asset](04-shared-asset.md) — Pass at farm level; allocation gap F105-01
- [05 Settlement](05-settlement.md) — Pass at farm level; F105-01
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Top findings

1. **F105-01 (Medium, confirmed)** — Shared-asset/fuel/wear/labour costs debit once at farm level; `enterpriseId` exists on work orders (defaults to `fieldId`, not tool-settable) and is used only for arbitration interleaving. No structured per-enterprise cost split exists in ledger postings.

Resolved items (scheduler arbitration/pause/resume wiring, state-derived `capacityResourcesForState`, live shared ancillary caps, land-enterprise NAV double-count removal) re-verified present — not re-reported.
