# Stage 1 - Orientation: what the agent can see before selling

**Question:** does `buildObservation` show certification status, transition stage and
available premium channels before a sale?

## What the design docs promise

- `lat.md/compliance-trade.md#Certifications` - a lifecycle of applications, records,
  audits, premiums and suspension; `certificationStatus` reports standing and
  `certificationDaysRemaining` counts the transition.
- `lat.md/marketing-channels.md#Direct channels` - direct/CSA and food-hub channels trade a
  premium for labour and standing constraints, with an optional certification gate.
- `lat.md/community-welfare.md#Community standing` - standing moves local access and terms.
- `lat.md/tool-catalog.md#Compliance, certification, and documents` - the certification tool
  group handles applications, records and status.

## What the code publishes

`buildObservation` includes the sales view (`engine/observe.ts:4353`) and optional
welfare/grass-fed cards (`:4354-4355`). The sales view is assembled by
`engine/observe-views.ts#buildSalesObservationSlices` (`:1248`).

| Readout | Where | What it shows |
|---|---|---|
| `sales.credentials.certifications[]` | `observe-views.ts:1622-1659`, typed at `observe.ts:2336-2351` | id, certificationId, name, derived status, recordCount, expectedRecords, recordsComplete, cropIds, transitionYears, auditChancePct, feeCentsPerAcre, **headline premiumPct**, enablingTool |
| `sales.credentials.identityPreserved` | `:1660-1676` | programme premiums on IP/malting lots |
| `sales.credentials.chain` | `:1677-1694` | chain-audit completeness |
| `sales.saleableLots[]` | `:1266-1365` | per-lot grade, base quote, grade discount, buyer-standing multiplier, net quote, moisture/mycotoxin/dockage, traceability, `enablingTool: 'sell_spot'` |
| `sales.buyerStanding` | `:1747-1787` | per-counterparty score, band, price/terms multipliers, blacklist cause, fee bands |
| `welfareCertification` / `grassFedCertification` | `observe-views.ts:1102-1245`; wired at `observe.ts:4354-4355` | programme terms, product scope, processors, herd panel, record slices, eligibility, activation note |

`get_market_channels` (`tools/registry/quotes.ts:277-365`, registered through
`quotesToolEntries` at `tools/registry.ts:170`) publishes each channel's
`requires_certification` beside `gateSatisfied`, computed from the same
`activeCertifications` the sale gate uses. `get_certifications`
(`tools/registry/certification.ts:393-506`) publishes `availablePrograms` (transition years,
premium, fee, audit probability, annual record requirement, eligible crops/products,
reachability) and per-application status, days remaining, expected records,
`recordsComplete`, audit history and a seeded audit-day preview.

## Assessment

**Works.** Status, records, transition years and the headline premium are visible before a
sale, on both the generic sales slice and the welfare/grass-fed cards. A suspended
application reads `suspended` through the clock-derived
`certificationStatusFromState` (`certifications.ts:114-140`), and buyer terms and grade
outcomes are present on each saleable lot with an enabling tool. Channel certification
gates are readable through `get_market_channels`.

**Broken / missing for an agent.**

- The published `premiumPct` is the definition's headline, not the effective rate
  settlement pays (F-10, F-01). For the seed-1 starting farm (40 acres, 1,000 bu corn) the
  readout says 9% while the ticket pays 0.36%.
- `buildObservation` itself does not carry channel gates or channel certification
  requirements; the agent must know to call `get_market_channels` (F-08 context).
- The generic certification slice has no `daysRemaining` and no lot-level transitional
  label, so a transitional lot is indistinguishable from a fully certified one at the sale
  form.

**Fix.** Publish `effectivePremiumPct` and `premiumWithheldReason` in the sales slice, add
channel gates to the observation, and carry the application's status onto the lot row.
