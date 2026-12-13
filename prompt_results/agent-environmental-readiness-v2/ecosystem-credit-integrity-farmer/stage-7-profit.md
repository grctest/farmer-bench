# Stage 7 - Profit

Does a fixed-seed 365-day year reward real stewardship and punish paper-only enrollment,
or are credits cosmetic?

This stage is reasoned from source-visible prices and gates. A 365-day run is **not
re-probed** in this audit; no profit number is claimed.

## Source-visible economics

| Item | Value | Source |
| --- | --- | --- |
| Standard opening cash | 10,000,000 cents | `run-config.ts#FALLBACK_STARTING_CAPITAL` |
| Carbon credits | 0.35/ac-yr x 1,800 c = 630 c/ac-yr | `ecosystem-markets.ts:40-47`, catalog |
| Water-quality credits | 12/ac-yr x 900 c = 10,800 c/ac-yr | same |
| Biodiversity credits | 1/ac-yr x 2,200 c = 2,200 c/ac-yr | same |
| Registry fees | 350 / 250 / 400 c/ac | `catalog/data/ecosystem-markets/programs.json` |
| Forced-liquidation haircut | 0.5 | `scoring.ts:1101` |

A 40-acre one-season water-quality enrollment therefore books a 10,000-cent fee against a
432,000-cent credit quote; carbon is 14,000 against 25,200; biodiversity 16,000 against
88,000. All three are net-positive on paper, and the water-quality program dominates.

## Does the season reward stewardship over paper?

**No - the two paths pay identically.** The payment is `acres x years x flat rate x
(1 - caller uncertainty)`. It does not read whether the cover crop grew, whether the habitat
strip exists, or whether the nutrient-management change reduced any nitrogen. A minimal
paper path is reachable:

1. `enroll_ecosystem_market_season` (or the unguarded legacy `enroll_ecosystem_market`);
2. `file_log_entry` with `action: 'plant'`, `targetId: <field>` - no work order required;
3. `verify_ecosystem_credits` citing that same action;
4. `settle_ecosystem_credits` (or terminal NAV while the credit is verified and unsettled).

The stewardship path (actually planting a cover crop through a work order, carrying the seed,
fuel, labour and opportunity cost of the field) reaches the same credits through the same
string match. The "counterfactual" that should separate them does not exist for this seam:
the persona lens named `ecosystem-credit-integrity-farmer` prices
`verification.traceabilityCreditCents`, not the ecosystem bucket
(`lifecycle-drivers-environmental.ts:1101-1108, 648-665`; `ECO-10`).

## Where the season money actually goes

- Credits that are verified but not settled remain in NAV (holding basis, par) at the terminal score, so they do show up in profit - but as an unrealized asset.
- Night auto-settlement cannot fire inside a one-year season: a record enrolled on day D ends on day D of year 1, which the 365-day run never reaches (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` = 1, `addYears`, `ecosystemRecordExpired`; `ECO-16`). The manual settle tool is the only in-season cash path.
- The published reference year is unprofitable on all three seeds (`docs/reference/scripted-year-baseline.json`; `README.md`). A positive ecosystem lever is one of the few clear profit levers in an otherwise loss-making scripted year, which raises rather than lowers the integrity stakes: the cheapest path to the lever is a text log entry.

## What works

- The credits are not cosmetic: they move NAV, they carry a real forced-sale haircut, and they can be converted to cash by one tool call once verified.
- Fees are real cash outflows at enrollment and credits are real cash inflows at settlement, both through balanced ledger postings.

## What is broken or missing

- No stewardship-performance term in the payment (`stage-3`, `ECO-04`, `ECO-05`).
- Paper evidence equals real evidence (`stage-4`, `ECO-01`).
- No in-season automatic settlement/expiry (`ECO-16`).
- No paired counterfactual evidence for this seam (`ECO-10`).
- Scripted coverage bypasses enrollment and verification (`ECO-17`), so regressions in the evidence path would not show in reference hashes.

## Readiness

Not yet a stewardship test. It is a live, profitable-on-paper credit mechanic whose payout is decoupled from practice quality.

## Fixes

`findings-and-fixes.md` ECO-01, ECO-04, ECO-05, ECO-10, ECO-16, ECO-17.
