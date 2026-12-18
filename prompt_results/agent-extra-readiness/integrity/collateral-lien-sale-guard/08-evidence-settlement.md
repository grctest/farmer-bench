# Stage 8: Evidence and settlement

**Question:** does a fixed-seed (`--seed 1`) year plus the lender harnesses show blocked pledged sales and cash-moving covenant remedies, or are they advisory-only?

## Evidence actually collected

Per the runner brief, no tests, harnesses or season simulations were run in this audit. Evidence is static: documented contracts, source symbols, and complete live-caller chains. Each conclusion below names the chain it rests on; no `--seed 1` output is claimed.

## Stage-by-stage result

| Stage | Question | Answer | Authority |
| --- | --- | --- | --- |
| 1. Orientation | Does the agent see pledges and lien status? | Mostly yes: `get_lender_status` + `observation.lender`; no lot badge. | `finance.ts` 1500-1770, `observe.ts` 3954-4000 |
| 2. Pledge | Does a real asset become pledged with no release? | Yes, state-derived and idempotent; pending pledge is advisory-only. | `finance-credit.ts` 781-891, `lender.ts` 637-791 |
| 3. Sale probe | Is a pledged sale blocked? | Not reliably. Guarded at main outlets; bypassed by haul, processing, negotiation, co-op, neighbour, donation, crop share. | see [03-sale-probe.md](03-sale-probe.md) |
| 4. Lien guard | Does the guard gate the actual handler? | Yes where called; not enforced by `sellSpotLot`, so it is a convention, not an invariant. | `markets.ts` 932-1084, `lender.ts` 844-934 |
| 5. Covenant check | Is a breach detected on live state and NAV? | Yes: Night pass from day 306, marker pass at day 275. One covenant has no writer; debt double-counts interest. | `lending-night.ts` 149-195, `lender.ts` 1018-1256 |
| 6. Remedy probe | Does `covenantRemedy` debit cash or only notice? | Waiver fee debits cash and steps the rate; default is rating/reputation plus notice. Late-charge cure and duplicate markers are broken. | `lender.ts` 546-564, 1129-1255 |
| 7. Settlement | Is the fee/step-up posted and does cash change? | Yes for the waiver fee (balanced posting, cash projection); yes for the step-up (next Night's rate). Default settles no cash. | `ledger.ts` 150-191, `lending-night.ts` 71-85 |

## Bottom line

- **Pledged sales:** partially functional. The lien guard is real and blocks at the main crop, livestock-product, direct, elevator, specialty, forward, machinery, structure, land, perennial, power-export, manure and fish outlets, but six settlement paths consume pledged lots without it, and the haul path rewrites the lot id so the main elevator outlet can sell pledged grain. The guarantee "pledged assets cannot be sold" is not a system invariant.
- **Covenant remedies:** partially functional. The waiver fee is a genuine cash-moving remedy routed through a balanced ledger posting, and the rate step-up is applied to interest. The default path is advisory beyond a rating band and reputation, and the late-season remedy can crash the invariant on a duplicate cure marker.
- **Not advisory-only:** the fee and step-up are live. **Not fully enforced:** the sale block and the default are not.

## Reproducing the evidence

No probe was run. A future authorized run could replay the chains above with `--seed 1` and inspect `get_lender_status`, `observation.lender`, the ledger postings for `Covenant waiver request`, and the `lender_spread_step_up_pts` funds key.
