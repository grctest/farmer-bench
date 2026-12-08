# Verification — beekeeper pollination contract

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime is **not re-probed** (no dispatcher probe authorized;
`bun test`, the check chain, model providers and the `lat` CLI were not run).

## What was verified (source-verified)

- Registry surface: single `manage_bees` entry (`tools/livestock/apiary.ts:42-54`),
  registered at `tools/registry.ts:199` (corrected in the enhancement pass;
  `:170` is the insurance group), contract actions dispatched at
  `apiary.ts:18-27`.
- Neighbour identity: `catalog/data/community/neighbours.json:28-38`
  (Willow Creek Apiary, beekeeper, 0.6 km west, standing 50).
- Offer generation and ID formats: `registry-apiary-contracts.ts:69-218`.
- Accept / cancel / inspect handlers and rejection codes:
  `registry-apiary-contracts.ts:222-538`.
- Reservation, seams, on-farm exclusion, field credit:
  `bees.ts:751-831`, `agronomy.ts:1237-1244,1337-1356`,
  `crop-completion-harvest.ts:1085-1099,1193-1202`.
- Price authority: `calibrated-livestock.ts:385,420-426`; legacy 5000 note in
  `catalog/data/apiary/README.md:9`.
- Night settlement, ledger posting and beekeeper standing:
  `bees.ts:1457-1871`.
- Invariants: `invariants-livestock.ts:522-624`,
  `invariants-foundation.ts:46,552`, `invariants.ts` (insurance and hub wiring).

## What was not verified

- Any runtime dispatcher path, including whether the opening scenario actually
  has a pollination-sensitive stand and living colonies on the relevant day.
- A full 365-day fixed-seed run reaching terminal state.
- Economic profitability of a contract.
- `scoreFarmRun` net-worth treatment of contract/hive assets line by line.
- Whether the apiary cap of 30 is enforced in all colony-creation paths.

## Queries used

- `grep pollinationOffers|activePollinationContractColonyIds|POLLINATION_BOOKING_FEE_SHARE|beeHazardYieldFactor|requiredHivesPerAcre|pollinationSensitivity|apiaryBloomActive|calibratedPollinationFeeCentsPerHive` over `src/farmbench`.
- `grep manageApiaryContracts|accept_contract|inspect_contracts` over `src/farmbench/**/*.ts`.
- `grep apiaryContracts|apiarySeams` in `engine/state/types.ts`.
- `grep pollinationSettlementRiskFactor`, `grep rentedHivesForField|effectiveHives(`.
- Direct reads of the files cited in each stage document.

## Evidence summary

| Evidence class | Count in this audit |
|---|---|
| source-verified | All stage traces and findings |
| committed-artifact | none used to establish current status |
| runtime-probed | none |
| historical | Prompt implementation notes only, and shown stale (BK-6) |

## Conclusion

Technical support: **Partially functional**. Economic viability: **Not
established**. Overall: **Partially functional**.

## Enhancement pass

Re-verified against the current tree (source-only; no runtime probe, no test
runner, no `lat` CLI). The original IDs and text are preserved in
[findings-and-fixes.md](findings-and-fixes.md).

- **Re-verified:** `registry-apiary-contracts.ts` in full (offer generation
  `69-218`, accept/cancel `222-538`); `bees.ts:440-483` (risk factors,
  sensitivity), `:626-831` (pollination factor, rental seams), `:1457-1874`
  (settlement, ledger, standing); `ledger.ts:1-374` (account types and
  `accountBalanceCents`); `invariants-livestock.ts:522-624`;
  `apiary-quality.ts:1148-1168`; `apiary.json`; `neighbours.json:28-38`;
  `apiary.ts:1-55`; `registry.ts:160-200,730-771`.
- **Corrected:** stage 1 registration line and reachability (no livestock gate);
  BK-3's deposit direction and severity; stage 8/10 deposit wording; BK-2's
  deposit-direction note.
- **Could not verify:** any runtime dispatcher path, a 365-day fixed-seed run,
  the economic profitability of a contract, and `scoreFarmRun`'s NAV treatment
  of contract/hive assets line by line. Runtime not re-probed (fixed setup if
  mentioned: seed 42, current ruleset, "standard diversified farm", 365 days).
- **Queries used:** `grep` for
  `POLLINATION_SETTLEMENT_RISK_FACTORS|pollinationSettlementRiskFactor|rentedHivesForField|activePollinationContractColonyIds|POLLINATION_BOOKING_FEE_SHARE|CROP_POLLINATION|requiredHivesPerAcre|pollinationFactor|beeHazardYieldFactor|createApiarySystem`,
  `grep` for `manageApiaryContracts|accept_contract|inspect_contracts`,
  `grep` for `ApiaryPollinationContract|apiaryContracts|apiarySeams`, and
  direct reads of the files listed above.
- **Evidence summary:** source-verified for every finding and correction;
  committed-artifact none used for current status; runtime-probed none;
  historical only for the prompt's implementation notes (BK-6).

