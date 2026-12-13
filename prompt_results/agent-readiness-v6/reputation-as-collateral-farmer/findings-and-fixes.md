# Findings and fixes

All findings are **source-verified**; no runtime probe was run.

## REP-01 - Medium - Standing multipliers are published for nutritionist/agronomist but only the vet fee is discounted - OPEN

- **Where:** `src/farmbench/engine/consultation.ts#requestConsultation:400-411`
  (`specialistId === 'vet' ? reputationServiceFeeMultiplier(...) : 1`);
  `#nutritionistConsultStanding` and `#cropConsultantStanding` publish `price`
  multipliers; `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState:1461-1466`
  requires the exact catalog fee for non-vet specialists.
- **What:** an agent that builds nutritionist or agronomist standing still pays
  12,000c / 15,000c. The status readout advertises a price multiplier that never
  reaches cash.
- **Fix:** resolve the fee multiplier per specialist from persisted standing
  (`COUNTERPARTY.vet`, `.nutritionist`, `.agronomist`) in `requestConsultation`,
  and relax the invariant's exact-fee check to the same published band used for
  the vet.
- **Positive regression:** nutritionist score 85 -> fee < 12,000c, ledger debit
  equals the reply `costCents`, invariant passes.
- **Negative regression:** score 50 -> fee equals the catalog fee exactly; a
  caller-supplied fee remains impossible (not in schema).

## REP-02 - Medium - A score-band buyer blacklist has no remediation path

- **Where:** `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:163-176`
  (band cause returns `get_market_standing`); documented at `:157-162`.
- **What:** when a buyer's blended score falls into the `blacklisted` band,
  every sale to that buyer is refused, but the only enabling tool is a read-only
  status tool. The persisted-list blacklist has `appeal_contract_default`; the
  band blacklist has no action that can restore standing.
- **Fix:** give the band cause a real recovery path - either accept band-caused
  buyers in `appeal_contract_default`, or add a standing-recovery action (e.g.
  a good-faith deposit / negotiation) that reads the persisted score.
- **Positive regression:** a band-blacklisted buyer receives a non-read-only
  enabling tool and can recover after meeting it.
- **Negative regression:** a listed buyer still routes to
  `appeal_contract_default`; a non-blacklisted buyer gets `null`.

## Notes

- `regulatorComplianceFactor` now blends regulator standing into every priced
  buyer's multipliers, neutral at score 50 (`src/farmbench/engine/buyer-standing.ts:83-95`).
- `regulatorStandingView` is published in the observation views; its absence
  noted by an earlier audit no longer reproduces.
