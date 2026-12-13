# Verification - beekeeper pollination contract

## Method

Source-only audit of the current tree (`/workspace/farmer-bench`). No app, dispatcher, test suite, check chain or model provider was run. Fixed setup for any future probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Semantic `lat search` was unavailable; navigation used direct reads.

## Verified in this session (source-verified)

- `src/farmbench/catalog/data/community/neighbours.json`: Willow Creek Apiary, kind beekeeper, 0.6 km west, standing 50.
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts`: `pollinationOffers`, `manageApiaryContracts` (offers, accept_contract, inspect_contracts, cancel_contract), offer ids, capacity, bidFactor fee, deposit posting, seam briefing, refund.
- `src/farmbench/engine/apiary-booking-fee.js/ts`: `POLLINATION_BOOKING_FEE_SHARE` (0.25), deposit/refund/settlement once-keys, `pollinationDepositPostedCents`.
- `src/farmbench/engine/bees.ts`: `POLLINATION_SETTLEMENT_RISK_FACTORS`, `pollinationSettlementRiskFactor`, `activePollinationContractColonyIds`, `isColonyReservedForPollination`, apiary contribution exclusion, Night settlement (risk/coverage/forage/fallout factors), deposit reconciliation, standing.
- `src/farmbench/engine/calibrated-livestock.ts`: `calibratedPollinationFeeCentsPerHive`.
- `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts`: consumers of the active contract colony ids.
- `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/negotiation.ts`: beekeeper counterparty.
- `src/farmbench/engine/state/invariants-livestock.ts`: `assertApiaryContracts`.
- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/spatial-realism.md`, `lat.md/state-seams.md`, `lat.md/crops.md`, `lat.md/marketing-channels.md`, `lat.md/finance-night.md`.

## Corrected prior claims

- "No fee posts at acceptance" is not current: a 25% booking deposit posts (cash received / `custom_work`), and cancel reverses it. The full fee is still not posted at acceptance.
- "The 25% advance is neither reversed nor disclosed" is resolved: cancel reports `feePolicy`/`refundedCents` and posts the refund once.
- "Risk strings do not price the fee" is partly current: they do not change the quoted per-hive fee, but they price the Night settlement.

## Not verified

- Runtime dispatch, offer generation in a live run and colony seam movement.
- Economic outcome (pollination income vs lost on-farm contribution) and any seeded run.
- Whether a fixed-seed 365-day run reaches a terminal state without a harness fault.

## Environment

- Workspace `/workspace/farmer-bench` readable throughout; no EIO was encountered on the paths read.
- Only files under `prompt_results/entity-readiness/contractors/beekeeper-pollination-contract/` were written.

## Evidence classes

source-verified: all findings and stage claims. committed-artifact: `lat.md/*` and catalog JSON. runtime-probed: none. historical: prior-run BK notes (re-checked in source).
