# Stage 7 — Profit (repeatability & settlement)

## Evidence matrix

| Gate | Path | Symbols | Class / verdict |
|---|---|---|---|
| Costs once | AI/semen fees, sync protocol costs, assist fees post veterinary→cash with cash re-derived from ledger (Stages 2/4); sync charged at scheduling via `pay()` (`advanced-reproduction.ts:137-155`) | SV — pass |
| Receipts once | Sale outlets remove head/lots once after `livestockSaleGate`; processing receivable on pickup day; weaned premium single-authority (`weanedHeadPremiumCents`, `livestock-growth.ts:309-316`; NAV `weanedHerdNavCents`) | SV — pass |
| NAV | `scoreFarmRun` consumes herd head/value; gate exposes `navCents: weanedHerdNavCents(herd)` (`livestock-sale-gate.ts:433`) shared by readouts and sales | SV — pass |
| Durable | `assertLivestock` in hub (`invariants.ts:100,153`; `invariants-livestock.ts:299`); cohort/individual consistency via detail tick; movements capped 256 with purchase row retained (lat/source) | SV — pass |
| Repeatable | Second cycle: sheep/swine fit arithmetically (237d/135d); cattle do not (463d, C-03). Rebreeding gates (voluntary wait, sow interval) persist across cycles | SV/arithmetic — **partial** |
| Economical | Managed vs neglected: every lever priced (conception probs, gestation loss ≤0.25, dystocia ladder, colostrum cover, wean premium 20c×weanWeight×head, sale gates) — but no paired seed run executed; C-04 movement overstatement does not move cash/NAV, C-01 shim moves nothing | **Not verifiable** |

## Trace

Terminal settlement is source-supported: fees once, gate before removal,
premium/NAV single authority, invariants in hub, year-boundary births ride
the same `daysBred` authority (no year reset of gestation found). Profit is
not established: the managed-vs-neglected delta depends on seeded draws
(conception, gestation loss, dystocia, neonatal mortality) that source alone
cannot aggregate into a NAV claim, and the cattle cycle cannot even complete
in-horizon from a fresh breeding (C-03) — any single-season cattle profit
claim for this persona would be arithmetically unsupported.

**Stage verdict: Partially functional technically; economic viability
Not verifiable.** Runtime not re-probed.
