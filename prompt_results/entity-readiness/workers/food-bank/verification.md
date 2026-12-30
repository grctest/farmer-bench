# Verification

Re-verified on 2026-12-30 against the current `src/` and `lat.md/` tree.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read directly from current `src/` and/or non-test `lat.md/`. |
| `committed-artifact` | Checked-in tests/docs; read, not executed. |
| `runtime-probed` | **None.** No fixed-seed dispatcher run, no `bun test`, no live provider. |
| `historical` | Prior audit notes only; never used for current status. |

## Fixed probe design (not executed)

If a runtime probe is later authorised, use this fixed configuration so results
are comparable:

- Seed: `workers-food-bank`
- Ruleset: `standard` (`configId: 'standard'`, `buildStartingState(catalog)`)
- Opening scenario: default catalog opening (`neighbours` include
  `neighbour-foodbank`, 3.1 km south, standing 50)
- Horizon: 365 days / 1,460 phase ticks (4 phases/day)
- Focus: 13 stages in this report, including a held-lot donation, a
  quantity-changed replay, a capacity over-run and a second-cycle donation.

## Source symbol anchors

| Anchor | File | Symbol | Used in |
|---|---|---|---|
| `src/farmbench/catalog/community.ts#loadCommunityCatalog` | present | present, exported | 01 |
| `src/farmbench/engine/community.ts#findNeighbour` | present | present, exported | 01 |
| `src/farmbench/engine/community.ts#counterpartyKindForNeighbour` | present | present, exported | 01 |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | present | present, exported | 01 |
| `src/farmbench/tools/registry/community.ts#communityToolEntries` | present | present, exported | 01,03,04 |
| `src/farmbench/tools/registry/community.ts#FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` | present | present, exported | 04,06 |
| `src/farmbench/engine/community.ts#deriveDonationTransferId` | present | present, exported | 04 |
| `src/farmbench/engine/community.ts#resolveDonationLot` | present | present, exported | 02,09 |
| `src/farmbench/engine/community.ts#donationOutletDecision` | present | present, exported | 02,09 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | present | present, exported | 03 |
| `src/farmbench/engine/community.ts#resetFoodBankIntake` | present | present, exported | 04 |
| `src/farmbench/engine/community.ts#communityReport` | present | present, exported | 01,03 |
| `src/farmbench/engine/community.ts#communityObservationBlock` | present | present, exported | 08,13 |
| `src/farmbench/engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM` | present | present, exported | 02 |
| `src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS` | present | present, exported | 02 |
| `src/farmbench/engine/community.ts#TRADE_COUNTERPARTY_KINDS` | present | present, exported | 01,10 |
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | present | present, exported | 02,07 |
| `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` | present | present, exported | 02,07 |
| `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` | present | present, exported | 07 |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | present | present, exported | 07 |
| `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | present | present, exported | 04 |
| `src/farmbench/engine/state/community-state.ts#FOOD_BANK_INTAKE_PHASES` | present | present, exported | 04 |
| `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` | present | present, exported | 04,11,13 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | present, exported | 12,13 |
| `src/farmbench/engine/finance/lifecycle-night.ts#communityComplaintsNight` | present | present, exported | 04,13 |
| `src/farmbench/engine/tick.ts#runTick` | present | present, exported | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | present | present, exported | 08,13 |
| `src/farmbench/engine/observe-views.ts#projectExternalities` | present | present | 08,13 |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | present | present, exported | 06,13 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | present, exported | 12 |
| `src/farmbench/engine/scoring.ts#computeNav` | present | present, exported | 06,12 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | present, exported | 06,12 |
| `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` | present | present, exported | 06 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | present | present, exported | 10 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | present | present, exported | 03 |
| `src/farmbench/engine/reputation.ts#recordCommunityReputation` | present | present, exported | 03 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | present | present, exported | 03 (adjacent) |
| `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` | present | present, exported | 02,10,11 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | present | present, exported | 01,05 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | present | present, exported | 05 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | present | present, exported | 01,05 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | present | present, exported | 01 |
| `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` | present | present, exported | 11 (FB-H1) |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | present | present, exported | 05 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | present | present, exported | 05,11 |

## Changed-source files named in the task brief

All present in the current tree and read:

- `src/farmbench/engine/workforce.ts`
- `src/farmbench/engine/delegation.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/community.ts`

`FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` and `TOWN_DONATION_MAX_DISTANCE_KM` are
exported and have live callers; `regulatorStandingView` is exported and used
outside the donation path (verified present, not re-reported).

## Design-document coverage

- Read in full: `lat.md/community-welfare.md`, `lat.md/tool-catalog.md`
  (community/markets sections), `lat.md/finance.md`, `lat.md/compliance-trade.md`,
  `lat.md/events-markets.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
  `lat.md/tool-domains.md` (settlement-guard paragraph), `README.md`,
  `CHANGELOG.md` (remediation waves), `lat.md/invariants.md`.
- Heading-indexed and keyword-swept for `donate|donation|food.bank|standing`:
  the remaining non-test `lat.md/*.md` files.
- Excluded as instructed: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`,
  `deferred/`.

## Command / tool notes

- No `bun test`, no full check chain, no live model provider was run.
- No file under `src/`, `tests/`, `lat.md/`, catalogs or config was modified.
- `prior/` and `probes/` (absent in this folder) were not touched.

## Summary

- Stage documents: 13 (sections 01–13).
- Findings: 2 High (FB-H1, FB-H2), 4 Medium (FB-M1..M4), 6 Low (FB-L1..L6).
- Overall verdict: **Partially functional** (source-only; runtime not re-probed).
- Technical support: **Partially functional** (core loop wired; FB-H1/FB-H2
  and FB-M1..M4 open).
- Economic result: **Not established** (no fixed-seed 365-day run); source shows
  no cash/receivable mint from a donation and donated standing neutralised.
