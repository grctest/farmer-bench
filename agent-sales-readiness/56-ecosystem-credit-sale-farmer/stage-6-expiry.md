# Stage 6 — Expiry

The agent needs stale ecosystem records to be removed with an economic consequence, not merely relabelled. The mechanical part is wired: `expireEcosystemRecords` is called every night through `expireEcosystemRecordsForState` from the compliance sweeper, and it mutates status to `expired` and emits a notice. The economic part is missing in the live `standard` run: expiry performs no cash reversal, no receivable write-off and no NAV adjustment, and because the auto-settlement path is unwired (stage 4), an expired *verified* record simply loses its status without ever paying. No catalog program can reach expiry within a 365-day season.

## What works

- `expireEcosystemRecords` (`src/farmbench/engine/ecosystem-markets.ts:384-404`) is a real state transform: it maps `enrolled`/`pending`/`verified` records to `status:'expired'` when `ecosystemRecordExpired(record, yearIndex, day)` (`:369-381`, used at `:392,398`) is true. It has a live production caller — `expireEcosystemRecordsForState` (`:407-433`, call at `:413`) — so it is not a published-but-dead helper.
- `expireEcosystemRecordsForState` applies the result to `state.ecosystemMarkets.records` (`:418-420`) and emits a deduplicated-by-id `ECOSYSTEM_RECORD_EXPIRED` notice for each newly expired record (`:421-432`). Its live caller is `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:225-233`, call at `:230`), reached from the night finance composer via `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:88-104` (call at `:99`)) and `finance-system.ts:118`. [[lat.md/simulation#Tick ordering]]
- Night ordering is coherent: `financialLifecyclesNight` (which contains its own expiry/settlement branch at `financial-lifecycle.ts:232-313`) runs at `finance-system.ts:99`, before the compliance expiry at `:118`, so a record settled at term is not incorrectly re-expired by the compliance sweeper in the same night.
- Unit coverage exists for state-backed expiry: `tests/unit/engine/wave-i-certifications-programs.test.ts:334-348` builds an enrolled record and asserts `expireEcosystemRecordsForState` changes it. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **Expiry is notice/status-only in the live path.** `expireEcosystemRecordsForState` (`ecosystem-markets.ts:407-433`) touches only records and notices — no ledger post, no `cashCents` write, no `other_income` reversal, no `creditsIssued` write-down (unlike cancellation, which zeroes credits at `:358-363`). A verified record that expires without a prior manual settlement keeps its `creditsIssued` value in the record while losing `verified` status; the value simply disappears from `get_ecosystem_markets`' `navCents` view (`advanced-systems.ts:190-202`) with no accounting entry.
- **The auto-settlement alternative is dead in `standard` (F-01).** `financial-lifecycle.ts:236-283` would pay a verified record at term end and mark `note:'credits settled'` before expiring, but it needs `options.ecosystemPrograms` (`:230,241-244`), which `catalogSystemOptions` withholds for `standard` (`systems.ts:78-82`). The result is an expired record with no payment and an `ECOSYSTEM_RECORD_EXPIRED` notice — a real state mutation with zero economic effect.
- **No in-season trigger.** Program `contract_years` are 3/5/5 (`programs.json:10,28,46`) and `endsYearIndex` is `start + contract_years` (`ecosystem-markets.ts:113-117,501-506`). The seed-1 probe recorded `ECO-0-1-1` with `endsYearIndex:5` at `yearIndex:0`, so an agent playing one 365-day season can never observe expiry at all. [[lat.md/simulation#Absolute day and horizons]]
- **Notice is invisible to the observation surface.** The only expiry signal is a notice with code `ECOSYSTEM_RECORD_EXPIRED` (`ecosystem-markets.ts:428`); `buildObservation` has no ecosystem alert (`observe.ts:736,895-918`), so an agent must query raw notices to learn that a record was retired.

## How to fix

1. Give expiry an economic leg: in `expireEcosystemRecordsForState` (`ecosystem-markets.ts:407-433`), when a `verified` record with credits expires without `note:'credits settled'`, either auto-post the quote to `other_income` using a passed-in program list, or post an explicit `expired_unsettled` write-off and zero `creditsIssued`; keep the note guard so the finance sweep cannot double-post.
2. Pass ecosystem programs for all rulesets (`systems.ts:78-99`) so the finance sweep can settle at term, and add a seeded test asserting `settledEcosystemIds`/cash on a synthetic short-term record in the default ruleset.
3. Add a 1-year program or horizon-aware end dates so expiry is observable in a 365-day run, and assert a fixed-seed record actually transitions to `expired`.
4. Surface `ECOSYSTEM_RECORD_EXPIRED` notices as an ecosystem alert in `buildObservation` (`observe.ts:895-918`) with the record id and economic outcome.

## Evidence

Source-verified: `ecosystem-markets.ts:369-381,384-404,407-433`; `compliance.ts:225-233`; `finance/lending-night.ts:88-104` (call at `:99`); `finance-system.ts:99,118`; `financial-lifecycle.ts:230,236-313`; `systems.ts:78-99`; `programs.json:10,28,46`; `observe.ts:736,895-918`; `tests/unit/engine/wave-i-certifications-programs.test.ts:334-348`. Seed-1 probe (ran): record `endsYearIndex:5` at `yearIndex:0`; no 365-day expiry could be observed, and none is claimed here. [[lat.md/compliance-trade#Compliance filings]] [[lat.md/validity#Publication gates]]
