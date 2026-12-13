# Stage 1 - Identity and terms

Entity: `collateral and lien`. Evidence class: source-verified unless labelled otherwise.
Runtime: not re-probed.

## Identity

The entity is a set of persisted application markers plus a state-derived valuation, not a
separate object:

| Marker | Meaning |
| --- | --- |
| `collateral_pledge:<id>` | asset pledged (`lender.ts#COLLATERAL_PLEDGE_PREFIX`) |
| `lender_payoff:<id>` | payoff posted, release authorised (`#LIEN_PAYOFF_PREFIX`) |
| `lien_release:<id>` | lender consent to sell (`#LIEN_RELEASE_PREFIX`) |
| `collateral_pledge_pending:<scheduledId>:<id>` | pledge tied to a disbursement |
| `covenant_breach_open:<year>:<name>` | open covenant breach |
| `covenant_waiver:<year>[:<name>]` | waiver record |
| `lender_cure_by:<year>:<day>` | cure deadline |
| `covenant_default:<year>` | uncured default |

`deriveCollateralFunds` rebuilds `collateral_value:<id>` funds from active pledges, dropping
released ones (`lender.ts#deriveCollateralFunds`).

## Terms authority

- `LENDER_COVENANTS`: seven names (`min_working_capital`, `max_debt_to_nav`,
  `min_current_ratio`, `capex_cap`, `no_new_debt`, `insurance_maintained`,
  `no_collateral_sale_without_consent`).
- `COVENANT_THRESHOLDS`: 500,000c / 0.6 / 1.2 / 200,000c.
- `COVENANT_CHECK_DAY = 306`, cure window 7 days.
- `GUARANTEE_FEE_BPS = 150`, guarantee rate discount 200 bps at full coverage.
- Advance rate `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100`.
- Review window days 1-30 and from operating-line due day 275; line due day 275.

All are exported constants in `src/farmbench/engine/lender.ts`; none is accepted from a
caller in the readout.

## Readout

`get_lender_status` (`src/farmbench/tools/registry/finance.ts`, order 31, phase `*`)
publishes borrowing base, covenant results and inputs, NAV, review window, package status,
line limit, persisted line limit/spread, rollover, standing band, rating, `primePct`,
`rateBps` (persisted rating), pledged collateral rows with `lienRelease`/`lienPayoff`/
`pledged`, payoff-ready and released ids, enforcement state, next covenant check day and
ignored args.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Terms are exported constants | `lender.ts` lines 76-98, 1279-1282 | source-verified |
| Markers define the lien lifecycle | `lender.ts` prefixes 562-586 | source-verified |
| Readout is state-derived | `registry/finance.ts#get_lender_status` | source-verified |

## Verdict

Fully functional for identity and terms.
