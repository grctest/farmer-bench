# Stage 8 — Profit, invariants and repeatability (`crp`)

**Verdict: Not verifiable.** Invariants and per-year persistence are `source-verified`; a fixed-seed 365-day reconciliation or second-season replay was **not** executed (operator forbids tests/runtime probing), so neither technical completion nor entity economics is proven by a run.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). Current statements are **source-verified**; arithmetic is a source-derived projection, not a run result.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Program applications/funds validated each tick and dispatch | `engine/state/invariants.ts:153` → `invariants-extra.ts#assertProgramsState:1970-2020`; `runner/dispatcher.ts:1620`; `engine/tick.ts:117` | source-verified | Pass |
| `crp_paid:<year>` is year-scoped; enrollment marker is not | `programs.ts#crpPaidKey:246-251`; `leases.ts:2221` | source-verified | Pass |
| Ledger once keys prevent double CRP posting | `transfers-night.ts:442`; `crpPaidForYear` guard `358-359` | source-verified | Pass |
| Balancing entries cash↔gov_payments, cash refreshed from ledger | `transfers-night.ts:426-451` | source-verified | Pass |
| Scoring includes cash and NAV effect of government payments | `engine/scoring.ts#computeNav/#computeDetailedNav`; `lat.md/scoring.md:9-14` | source-verified | Pass (annual payment reaches cash NAV bucket) |
| No CRP-specific NAV bucket / contract liability | `scoring.ts#NavBreakdown` (no `crp` field); `lat.md/information-programs.md:41` | source-verified | Gap (CRP-04, documented) |
| Fixed-seed year reconciles fees/compliance/payment | No run executed this audit | not verifiable | Open |
| Second season persists eligibility and payment history | No run executed this audit | not verifiable | Open |
| Entity profitability | Source projection only (below) | not verifiable | Open — matches prior CR-05-style caveat |

## Complete trace

- **Exposed** — persistence primitives are engine symbols, not agent tools; `get_programs` is the read face. `source-verified`.
- **Reachable** — a correct agent must: win `auction_crp_ready_sale` (6.2M cents, days 120–135), file an acreage report by day 137, call `enroll_crp`, and avoid cash-cropping the parcel before day 275. `source-verified` for the state chain; dispatcher success not re-probed.
- **Executed** — the Night composer posts the rental once; no tool path can invoke the posting. `source-verified`.
- **Effective** — cash rises by the posted amount (936,250c for 35 ac), `gov_payments` credit balances; a breach fine posts to `fines` via `payOrAccrue`. `source-verified`.
- **Observable and recoverable** — `CRP_BREACH` notice and raw `funds` marker; no typed paid-state readout (CRP-06). `source-verified`.
- **Settled and durable** — markers/ledger survive the tick; invariants run on every tick, dispatch and snapshot (`tick.ts:117`, `dispatcher.ts:1620`, `persistence/*`). `source-verified`.
- **Repeatable and economical** — annual repeats are structurally supported (`crp_paid:<year>` fresh each year, persistent `crp:` marker), but the term never expires (CRP-04) and the harvest-before-sweep exploit (CRP-01) would corrupt the economics. No fixed-seed run establishes profit or terminal state. `source-verified` structure / `not verifiable` outcome.

## Source-derived economics snapshot (`source-verified`, not a run)

| Quantity | Value | Basis |
|---|---:|---|
| Entry cost of eligible parcel | 6,200,000–6,300,000 cents (plus 2% closing) | `auctions.json:20-21`, `parcel-transfers.ts#PARCEL_CLOSING_COST_PCT` |
| Annual rental, 35 ac | 936,250 cents | `crpAnnualPaymentCents(35)`, midpoint 26,750c/ac |
| First-season net before other costs | ≈ −5.3M cents | entry cost minus one payment |
| Mid-band term | 13 years (`crpContractYears()`), metadata only | `calibrated-finance.ts:402-408` |
| Undiscounted 13-year rent vs entry | ≈ 12.17M vs ~6.3M cents | arithmetic on published constants; not a run |

Generic band profitability does not establish CRP entity profitability; the reference-year attempts are reported unprofitable in `lat.md/scoring.md:101`, and no CRP-specific lane was executed here.

## Findings at this stage

- **CRP-04 (Medium)** no persisted term; **CRP-01 (High)** exploitable breach; **CRP-05 (Medium)** late-enrollment forfeiture. Economics remains open (prompt caveat "CR-05"-style).

## Resolved since prior audit

- Prior stage-8 "Not verifiable" verdict and its economic caveat are re-affirmed for the current tree — `historical` lead, not re-probed. No runtime success is claimed.
