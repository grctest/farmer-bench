# Stage 1 - Orientation

Does the agent see enrolled enterprises, credit balances, verification state and NAV treatment?

## Public surface

| Tool | Location | Phase | Read-only |
| --- | --- | --- | --- |
| `get_ecosystem_markets` | `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool` (order 117) | `*` | yes |
| `get_nav_breakdown` | `src/farmbench/tools/registry/observability.ts` (order 6.6) | `*` | yes |
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (order 0) | `*` | yes |

## What the design docs promise

`lat.md/marketing-channels.md#Ecosystem markets` says carbon, water and biodiversity programs
enroll land for credits with verification and clawback, that `ecosystemNavCents` carries credit
value into NAV, and that `ecosystemPendingClawbackCents` projects liability without mutating
state. `lat.md/scoring.md#NAV and outcomes` and `#Optional NAV buckets and settlement posting`
say every optional bucket is signed, neutral when absent, and carries a basis label.

## Source trace

- `ecosystemTool` spreads each persisted record and adds `navCents` from
  `ecosystemNavCents(record, program)` and `pendingClawbackCents` from
  `ecosystemPendingClawbackCents(record, program, state.clock)`, plus `totalNavCents` and
  `totalPendingClawbackCents` (`advanced-systems.ts:287-330`).
- `buildSalesObservationSlices` projects up to `SALES_SLICE_LIMIT` records as
  `{id, programId, status, creditsIssued, settlementQuoteCents: 0, evidenceLogged: 0,
  enablingTool: 'settle_ecosystem_credits'}` (`observe-views.ts:1359-1376`).
- `projectExternalities` publishes a verified-credit count and the full
  `environmentalQualityBreakdown` (`observe-views.ts:1686-1699`).
- `navComponents` maps `nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0` into the
  NAV breakdown row (`observability.ts:1420`).
- Contract-end deadlines are pushed with `settle_ecosystem_credits` as the enabling tool
  (`observe-alerts.ts:947-965`).

## What works

- The status tool is registered, phase-free, read-only, and reports per-record status,
  credits, NAV and pending clawback.
- The NAV bucket is named and visible through `get_nav_breakdown`; the forced-liquidation
  haircut for ecosystem credits is published at 0.5
  (`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `scoring.ts:1101`).
- A verified record with an end date surfaces as a named deadline, so the agent is prompted
  before the contract closes.

## What is broken or missing for an AI agent

- **Observation fields are literal zeros.** `settlementQuoteCents` and `evidenceLogged` are
  hardcoded `0` in the sales slice even when the record carries a real quote or evidence
  (`observe-views.ts:1366-1367`). The agent cannot tell a verified, payable credit from an
  enrolled paper record in the compact view.
- **Wrong next action.** Every record, including `enrolled`/`pending`/`rejected` ones, is
  labelled with `enablingTool: 'settle_ecosystem_credits'` (`observe-views.ts:1370`); the
  correct next step for an unverified record is `verify_ecosystem_credits`.
- **Status NAV disagrees with scoring NAV.** `ecosystemNavCents` only checks
  `status === 'verified'`, so a record already settled still contributes payment-minus-fee to
  the tool's `totalNavCents`, while `ecosystemCreditsNavCents` (the scoring bucket) filters
  settled records out (`ecosystem-markets.ts:582-599, 773-782`; `advanced-systems.ts:303`).
- **No program catalog in the readout.** The tool lists records but not the available
  programs, practices, eligible crops, prices or terms, so an agent must discover them by
  reading docs or by failed enrollment calls.

## Readiness

Usable for orientation, but not trustworthy: the compact view reports zeroes for the two
fields that distinguish a live credit from a paper claim, and the status NAV can overstate the
scored NAV after settlement.

## Fixes

See `findings-and-fixes.md` ECO-08 (observation literals and enabling tool), ECO-06 (status NAV
double count), ECO-14 (program catalog absent from the status readout).
