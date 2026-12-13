# Path: NAV truth and observation

Scope: whether `ecosystemNavCents` credits only live verified credits, and
whether the agent sees the permanence obligation before enrolling. Docs:
`lat.md/scoring.md#NAV and outcomes`,
`lat.md/marketing-channels.md#Ecosystem markets`.

## NAV

`ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:773-782`):
returns `0` unless `record.status === 'verified'`, otherwise
`credit payment - registryFeeCents`.

Consumers:

- `ecosystemCreditsNavCents` sums verified, unsettled records
  (`:582-599`), used by `defaultEcosystemCreditsCents`
  (`src/farmbench/engine/scoring.ts:302-323`);
- the scoring bucket `ecosystemCreditsNavCents` (`scoring.ts:97`, `:231`,
  `:941`, `:1023`) and the audit alias check (`:1462-1467`);
- `get_ecosystem_markets` publishes `navCents` and
  `pendingClawbackCents` per record
  (`src/farmbench/tools/registry/advanced-systems.ts:294-313`).

A rejected or cancelled record is excluded because its status is no longer
`verified` (cancel zeroes credits at `ecosystem-markets.ts:613-618`). A settled
credit is excluded by the note check (`scoring.ts:310-314`).

## Observation before enrolling

The ecosystem observation slice type (`src/farmbench/engine/observe.ts:2077-2088`)
has `id`, `programId`, `status`, `creditsIssued`, `settlementQuoteCents`,
`evidenceLogged` and `enablingTool`, plus `verifiedCredits` - no permanence
years, no pending clawback and no contract end. The producer
(`src/farmbench/engine/observe-views.ts:1356-1379`) fills
`settlementQuoteCents: 0` and `evidenceLogged: 0` as hardcoded placeholders.

`get_ecosystem_markets` does publish `pendingClawbackCents` for already-enrolled
records (`advanced-systems.ts:294-313`), but that is a status call after
enrolment, not a pre-enrollment observation.

## Assessment

PASS for objective 5 in the narrow sense: failed (`rejected`) and clawed-back
(`cancelled`) lots contribute 0. Two gaps are reported:

- F3: no permanence/contract-end/clawback data in `buildObservation`, and two
  observation fields are hardcoded zero placeholders
  (`observe-views.ts:1362-1371`).
- F5: a verified record with a positive projected clawback is still NAV-carried
  until it is cancelled or expires, because NAV does not net
  `ecosystemPendingClawbackCents`.

Runtime behaviour not re-probed.
