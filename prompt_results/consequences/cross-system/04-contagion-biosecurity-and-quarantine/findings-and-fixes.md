# Findings and fixes

## Resolved since prior audit
No prior audit exists for this prompt id (`prompt_results/consequences/cross-system/04-...` was absent
before this run). Nothing to resolve or re-open.

## Critical
None.

## High
None.

## Medium

### F1 — Processor acceptance trusts caller booleans instead of persisted disease/withdrawal truth
- **Where**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`:964-999`).
- **Caller chain**: processor delivery handler → `processorDeliveryAcceptance`.
- **Persisted before/after**: the helper reads no herd/state id; `clinicalSick`, `quarantined`, `withdrawalActive` are arguments.
- **Ledger/NAV effect**: a stale argument can accept a quarantined or withdrawing animal, removing head and posting processor cash; NAV falls less than it should.
- **Evidence class**: source-verified.
- **Fix**: take the authoritative `LivestockSaleGateResult` (or `HerdState`) and derive the booleans internally; refuse when the gate result is absent or `allowed=false`.
- **Positive regression**: herd with active withdrawal → refused, head unchanged, no cash.
- **Negative regression**: clean herd → accepted exactly once, slot ledger increments once.

### F2 — Control-zone/standstill hop depends on caller distance for unlinked, non-avian herds
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), consumed at `:537-580`.
- **Caller chain**: `livestockSaleGate` → `persistedZoneDistanceMiles` → zone checks.
- **Persisted before/after**: no write; distance from `premisesId`/`movements` or caller.
- **Ledger/NAV effect**: an in-zone non-avian animal can be sold despite an active HPAI zone.
- **Evidence class**: source-verified.
- **Fix**: persist premises geolocation; block all species when an active zone exists and distance is unresolved.
- **Positive regression**: unlinked cow herd near an active zone → CONTROL_ZONE_BLOCK.
- **Negative regression**: linked same-premises herd → blocked; distant herd → OK.

## Low

### F3 — Honey hold covers only `honey_extracted`
- **Where**: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (`:954-969`) returns `false` for any other product id; `livestock-sale-gate.ts#livestockLotWithdrawalBlock` (`:237-238`) also exempts `honey_extracted`.
- **Detail**: if comb honey, beeswax or other hive products are saleable ids, they bypass the apiary withdrawal/residue hold.
- **Evidence class**: source-verified (scope of the check); full product id list not enumerated in this pass.
- **Fix**: gate every hive-derived product id, or centralise hive-product ids in one set read by both gates.
- **Positive regression**: comb honey during withdrawal → refused.
- **Negative regression**: clean extracted honey → saleable.

### F4 — Herd disease countdown has no year stamp of its own
- **Where**: `src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState` (`:77-88`).
- **Detail**: `daysRemaining` is relative; year-boundary survival relies on the Night decrement and on the paired `HealthEpisodeState.startedYearIndex`. Not proven to survive a rollover without double-decrement or silent clear.
- **Evidence class**: source-verified (shape); boundary behaviour unverified.
- **Fix**: pair the countdown with an absolute `untilYearIndex`/`untilDay` (or assert the episode link) and add an invariant.
- **Positive regression**: disease carried across day 365 keeps `daysRemaining` monotone and quarantine active.
- **Negative regression**: cured herd → quarantine cleared.

### F5 — Implementation-map documents named by the contract are absent
- **Where**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- **Evidence class**: committed-artifact.
- **Fix**: restore them or update the contract's map.
- **Positive regression**: `lat check` resolves links.
- **Negative regression**: n/a.
