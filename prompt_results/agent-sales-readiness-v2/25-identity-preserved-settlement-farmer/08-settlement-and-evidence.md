# Stage 8 — Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

## What works

- **source-verified** The mechanic is reachable inside a season: a specialty contract can be signed,
  documents filed, a lot sampled and settled in the same year, and the settlement posts cash
  (`markets-specialty.ts:33` settlements; `sign_specialty_contract` order 31.2).
- **source-verified** Cash lands in `cash`/`crop_sales` and therefore in NAV through the ledger
  projection (`lat.md/finance.md#Ledger`).
- **committed-artifact** A paired counterfactual lens exists:
  `marketLens('39-specialty-contract-farmer', 'market.corn specialty price', 570, 300,
  ['contracted', 'spot-only'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1373`),
  which is the harness's committed evidence that the specialty price rail can be compared to a
  spot-only rail.
- **committed-artifact** `src/farmbench/engine/specialty-contracts.ts` carries the
  `@lat` binding to `compliance-trade#Specialty contracts and identity preservation`
  (`specialty-contracts.ts:182`).

## What is missing for an evidence claim

- **source-verified** No runtime probe was run in this session (no targeted test was indispensable),
  so the end-to-end cash effect is established by source tracing, not by an executed run.
- **source-verified** Buyer standing is untouched by specialty settlement: `postSpecialtySettlement`
  posts only cash/crop_sales and consumes a processor slot; nothing calls a reputation or
  buyer-standing writer. The value lands in cash and NAV, not standing.

Verdict for this stage: the mechanic is not cosmetic, but "standing" is out of reach by design.
