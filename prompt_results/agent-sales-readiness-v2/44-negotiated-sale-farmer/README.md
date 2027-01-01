# Prompt: The negotiated sale farmer

Audit of `prompts/sales-prompts/44-negotiated-sale-farmer.md`, re-derived from the current tree on 2026-12-29 with fixed-seed (`--seed 1`) dispatcher probes.

## Verdict

**Pass — all audited defects implemented and verified (2026-12-31)** — the hidden-reservation / geometric-concession / hard-band sale loop is live end-to-end through the public tool surface, the mark is now grade-aware, the concession schedule converges on the hidden reservation, negotiation is discoverable from observation, and repeated offers no longer trip the strike lockout.

- Reservation prices are seeded from `seed` + session + day and never read from caller input; the public session shape omits them.
- `make_negotiation_offer` mutates persisted session state through the dispatcher; `settle_negotiated_sale` settles at the engine-derived agreed price, ignores a caller `priceCents`, refuses an out-of-band price, posts real cash, and moves buyer standing.
- Fixed in this pass: the negotiation mark and settlement band now anchor on `spotQuoteForLot` for inventory-lot subjects (F-01); the per-round concession schedule is recalibrated to converge within 10% of the hidden reservation by the last round (F-02); observation publishes a floored `sales.negotiation` slice and the `negotiation` opportunity (F-03); repeating an identical offer returns `COUNTERED` without a three-strike lock (F-04); the season probe now completes a real harvest → negotiate → settle chain (F-05); an accepted offer discloses its settle-before-expiry window. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

Original audit snapshot (kept for traceability): a US No. 3 lot once settled at `515` against a `437` grade-adjusted spot quote; the concession schedule moved only `453 → 453 → 454 → 454`; observation did not surface `open_negotiation`/`settle_negotiated_sale`.

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Anchor symbols resolve in `src/` | 8/8 | source-verified |
| `seededReservationPriceCents` live callers | 3 (`createNegotiationSession`, `submitNegotiationOffer`, `reopenNegotiationSession`) | source-verified |
| Caller `fairPriceCents`/`relationshipScore` ignored | yes, echoed in `ignoredArgs` | runtime-probed (seed 1) |
| Reservation absent from public session payload | yes | runtime-probed (seed 1) |
| Offer persists session state | yes (`offers`, `status`, `relationshipScore`) | runtime-probed (seed 1) |
| Geometric concession schedule | present, but ~0.5 c/bu over 4 rounds | runtime-probed (seed 1) |
| Agreed price is what settlement pays | yes (300 c/bu offered, 300 paid; caller `priceCents:1` ignored) | runtime-probed (seed 1) |
| Out-of-band agreed price refused | yes (`VALIDATION_ERROR`, status → `refused`) | runtime-probed (seed 1) |
| Settlement posts cash + standing | cash +300,000 = 1000 bu × 300; standing 50 → 52; ledger balanced | runtime-probed (seed 1) |
| 365-day negotiated-sale season | **not evidenced** — capped probe never harvested a lot | gap |

## Report contents

- [verification.md](verification.md) — anchor/live-caller table and probe inventory
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-reservation.md](02-reservation.md)
- [03-concessions.md](03-concessions.md)
- [04-offers.md](04-offers.md)
- [05-agreed-price.md](05-agreed-price.md)
- [06-hard-band.md](06-hard-band.md)
- [07-settlement.md](07-settlement.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)

## Method

- Evidence classes: `source-verified` (code path traced statically), `runtime-probed` (seed 1 dispatcher run), `gap` (not verified in this pass).
- Probes live in `probes/`; outputs are `*.output.txt` beside each script:
  - `probe-negotiation-loop.ts` — exposure → open → offer → agree → settle → band rejection.
  - `probe-observation-and-grade.ts` — observation surface and grade-adjusted mark.
  - `probe-concession-schedule.ts` — round-by-round counterquote and public offer redaction.
  - `probe-season-365-fast.ts` — capped season probe (`probes/probe-season-365-fast.output.txt`); its output is recorded as a gap, not as evidence of a successful year.
- Design docs read: `README.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/events-markets.md`, `lat.md/enterprise-economics.md#Options and negotiation`, `lat.md/tool-domains.md#Negotiation session redaction`.

