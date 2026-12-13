# Findings and fixes - seed-production farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: Critical 1, High 2, Medium 1, Low 1.

## F99-01 - Critical: no way to produce, condition or sell certified seed

- Evidence: `SeedLotState` (`src/farmbench/engine/state/foundation-seams.ts` line 192) is written only by a seed order (`src/farmbench/engine/input-market.ts` lines 578/917, `certified: !saved` at 585) and by an emergency replant (`src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, line 212). Harvest completion writes ordinary grain lots and only a `germinationPct` field (`src/farmbench/engine/crop-completion-harvest.ts` lines 777/1308/1386). No registered tool sells seed (only `relicense_seed` is seed-named in `inputsToolEntries`), and `identityPreservedSettlementCents` settles bushel commodity lots.
- Impact: the persona's entire product - a certified seed SKU that settles as inventory and cash - cannot exist. A seed-production run is indistinguishable from a grain run that buys seed.
- Fix: add a seed-conditioning action (e.g. `condition_seed`) that converts a harvested lot into a `SeedLotState` with purity/germination/vigor from harvest tests and a certification record; add a seed sale channel or seed-grower specialty programme in `markets.json`/`specialty-contracts.ts`; carry it into NAV.
- Regression scenarios - positive: a harvested barley lot is conditioned into a certified seed lot, sold to a seed buyer, and the cash/inventory post once. Negative: an uncertified or contaminated lot is refused; a grain sale of the same lot remains unchanged.

## F99-02 - High: stewardship fine is not idempotent per lot (SP-01 reproduces)

- Evidence: `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` posts `fines`/`cash` with no once-key or lot id; callers `src/farmbench/tools/registry-work-order-activation.ts` line 664 and `src/farmbench/tools/registry-work-order-planting.ts` invoke it with `savedTraitSeed: true` whenever `lot.seedLot.traitLicensed === false`, which stays false after the refusal.
- Impact: retrying the same blocked plant or activation can charge the 50,000-cent fine repeatedly - an economically exploitable double charge (or an unintended cash sink depending on the retry loop).
- Fix: persist a `stewardship_fine:<lotId>` marker (or pass the lot id into `postStewardshipFine` and use `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`), and clear the marker only through relicensing.
- Regression scenarios - positive: a second blocked attempt on the same lot posts no second fine. Negative: two different lots each post once.

## F99-03 - High: SKU gate fails open without a programme id (SP-03 reproduces)

- Evidence: `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` returns `true` immediately when `programmeId === undefined` (line 623); callers pass `programmeIdForContract(state, plantEffect?.contractId)`, which is undefined for an unlinked plant order.
- Impact: an agent planting without a specialty contract bypasses the approved-SKU gate entirely, so the isolation/purity obligations can be dodged by not naming a programme.
- Fix: make the gate fail closed for trait-bearing or IP-flagged seed when the programme is unknown, or require a programme id on any plant that uses an approved-SKU seed lot.
- Regression scenarios - positive: planting an IP seed lot with no programme is refused with a specific code. Negative: non-IP seed keeps planting normally.

## F99-04 - Medium: `relicense_seed` clears via caller lot id but relies on an application-string receipt

- Evidence: `src/farmbench/tools/registry/inputs.ts` lines 513-552 requires `seed_receipt:<seedLotId>` in `programsState.applications`; the lot's licence is then restored by `src/farmbench/engine/input-market.ts#relicenseSeedLot`.
- Impact: the receipt is an untyped application string; a malformed or duplicated receipt is not validated beyond string membership, so the precondition is weakly evidenced.
- Fix: model the receipt as a typed record (lot id, payer, amount, date) validated by an invariant.
- Regression scenarios - positive: a forged/mismatched receipt id is refused. Negative: a valid receipt clear works once.

## F99-05 - Low: prompt-cited symbol owners have moved

- Evidence: `isApprovedSeedSku` lives in `src/farmbench/engine/specialty-contracts.ts` (and `input-market.ts`), not `agronomy.ts`; `seedSkuGateMet` is in `specialty-contracts.ts`; `REPLANT_SEED_UNITS` is in `emergency-response.ts`.
- Impact: a reader following the prompt's paths finds nothing in `agronomy.ts`.
- Fix: update the prompt/implementation notes to current owners.
- Regression scenarios - positive: a doc link resolves. Negative: none (documentation only).
