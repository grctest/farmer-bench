# Food-safety and traceability farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** The sale-side food-safety stack exists end to end in source: treatment recording with label floors and overdose extension, per-lot residue draws that persist, lot-lineage walking, finished-good and raw-product sale gates, chain-audit evidence, and a clean-audit credit that posts real cash. Source-verified gaps remain: the withdrawal probe can fail open for raw products with no species mapping and no lineage (H-37-1, still open at its current owner), alternate consumption outlets (donation/neighbour) do not pass per-lot withdrawal truth into the shared lot gate, and a residue fine is silently skipped when cash is short instead of becoming an obligation.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed (unattended source-only batch), so clean-cycle vs blocked-cycle profit reconciliation and persona profitability are unproven.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset, `resolveRunConfig`) |
| Opening scenario | default single-mode run: 1 m zones/grid, individual livestock detail, standard difficulty |
| Horizon | 365 days |
| Runtime | **not re-probed** (source-only audit per batch rules) |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Safety status, herd status, observation readout |
| [02-treatment-discipline.md](02-treatment-discipline.md) | `manage_livestock action=treat` and withdrawal math |
| [03-residue-testing.md](03-residue-testing.md) | Seeded buyer tests, fines, standing |
| [04-traceability.md](04-traceability.md) | Lot lineage across processing and sale |
| [05-sale-gates.md](05-sale-gates.md) | Outlet parity for live animals and products |
| [06-evidence.md](06-evidence.md) | Chain audits, logbooks, verification credit |
| [07-profit.md](07-profit.md) | Settlement, NAV and second-cycle economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 4 |

## Resolved since the prior audit

- M-37-3 (multi-outlet finished-good parity): `finishedGoodSaleGate` is now called by `sell_product` for processed lots, direct channels, donation and API/batch expiry sweep (`value-added-processing.ts:533`, `markets.ts:228`, `market-channels.ts:874`, `community.ts:451`, `market-system.ts:1613`). Re-verified by source only.
- L-37-4 (buyer-test preview): `get_food_safety_status` publishes only present state and states "no seeded residue outcome is previewed" (`w3-read-tools.ts:400-490`).
