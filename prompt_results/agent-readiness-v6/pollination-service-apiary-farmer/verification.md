# Verification - pollination-service-apiary-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- One `manage_bees` registration (`src/farmbench/tools/livestock/apiary.ts:46`);
  `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` routed to
  `manageApiaryContracts` (`apiary.ts#invokeApiaryTool`).
- Generated closed `manage_bees` schema admits the contract arguments
  (`input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS`).
- Offer derivation with bloom windows, `requiredHives`, `maxHives`,
  `observationOnly`, `settlementRisk`, seeded bid factor
  (`registry-apiary-contracts.ts#pollinationOffers`).
- Accept/cancel validation, deposit and refund once-keys, seam stamping and release
  (`manageApiaryContracts`).
- Colony reservation excludes hives from the honey pool
  (`activePollinationContractColonyIds`), while `rentedHivesForField` credits the
  contracted field (`bees.ts:761,793`).
- Pollination factor formula and live consumers (`pollinationFactor`,
  `agronomy-field-weather.ts:17`, `agronomy.ts:1260,1367`,
  `crop-completion-harvest.ts:1198`).
- Fee from the calibrated band with no caller fee input
  (`calibrated-livestock.ts:420`).
- Delivery settlement factors, booking-fee fallback, once-keyed cash/custom_work postings
  (`src/farmbench/engine/bees.ts`).
- `assertApiaryContracts` invariant (`invariants-livestock.ts:553`).
- Calendar-fallback contracts have no field seam (PS-01).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether pollination rental is profitable versus honey forgone under a fixed seed.
- Exact seeded audit outcomes of contract settlement in a live run.
- Year-boundary behavior of long-horizon contracts beyond the 365-day run.

## Queries used

- `grep "manage_bees"` routing and registration.
- `grep` for `activePollinationContractColonyIds`, `rentedHivesForField`,
  `pollinationFactor`, `pollinationSensitivity`, `requiredHivesPerAcre` call sites.
- `grep calibratedPollinationFeeCentsPerHive` and `feeCentsPerHive` in the contract
  registry.
- `grep bloomOverlapDays` across `src/farmbench`.
- Direct reads of `registry-apiary-contracts.ts`, `apiary.ts`,
  `invariants-livestock.ts#assertApiaryContracts`, and the `bees.ts` settlement block.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The pollination-rental loop is implemented (exposure, reservation, fee authority,
field credit, once-keyed settlement, invariants). The open items are the calendar-offer
seam trap and the absence of any fixed-seed economic evidence.
