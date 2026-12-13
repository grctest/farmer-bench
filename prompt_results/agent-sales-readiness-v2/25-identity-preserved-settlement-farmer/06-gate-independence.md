# Stage 6 - Gate independence

Question: fail each gate in turn; every failure must block the premium, not just warn.

## Evidence chain

- Settlement: `market-sale-paths`-style early return at `markets-specialty.ts:1166-1236` whenever `usesPersistedGates && gates !== undefined && !gates.allMet`. The response lists `failed: specialtyIdentityFailures(gates)` and `settlementCents: 0`, and no inventory is consumed.
- Per gate, with a persisted contract/lot identity:
  - `approvedSku` false (bad SKU or `corn_early` without an in-tolerance sample) -> `allMet` false -> rejection.
  - `isolation` false (missing/short recorded distance) -> rejection.
  - `cleanout` false (zero or short logged hours) -> rejection.
  - `offType` false (no sample or above 2%) -> rejection.
  - `refuge` false (missing figures or below 20%) -> rejection.
  - `audit` false (saved trait seed) -> rejection.
- `sample_lot` performs the same gate evaluation and persists the identity, so an agent can see each failure before settling (`markets-specialty.ts:674-690`).
- Caller gate arguments are echoed as ignored (`:1369-1382`), so a caller cannot turn a failed gate into a pass.

## What works

Each gate independently blocks the premium. There is no "warn only" path: the only alternative outcome is the canola feed diversion, which is a different (discounted) settlement, not a premium.

## What is broken or missing

- The `allMet` string-truthiness bug (`specialtyIdentityGates:1266`, stage 3) means `cleanoutEvidence` is not independently represented, though the boolean `cleanout` gate covers it today.
- A gate that the programme does not list is *waived*, not failed - correct by design, but the response does not distinguish "waived" from "passed" (`identityGates` booleans only).
- `refuge` is enforced when refuge figures exist even if the programme does not list `refuge_record` (`:1245-1253`), so leftover seed-lot refuge data can block a programme that never asked for it.

## Agent impact

The agent can rely on "any false gate blocks", and can predict which gate is missing from `sample_lot`'s `failed` list.

## Fix

Add a per-gate `status: 'met' | 'failed' | 'waived'` view, and only enforce `refuge` when the programme lists the document (or document the stricter behaviour).
