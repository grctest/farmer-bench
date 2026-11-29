# Findings and fixes — The seed-production farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

All prompt-cited symbols resolve in current source — **source-verified**: `isApprovedSeedSku` (`engine/specialty-contracts.ts:551`), `seedSkuGateMet` (`:592`), `IP_ISOLATION_REQUIRED_M` and `REFUGE_REQUIRED_PCT` (specialty-contracts), `SAVED_TRAIT_SEED_FINE_CENTS` (`:345`), `plantingBlocked` (`:348`), and `relicense_seed` (`tools/registry/inputs.ts:496`). Prior findings are **historical** leads only.

## Resolved since the prior audit

**None.** Every finding previously reported in this folder (SP-01, SP-02, SP-03) still reproduces in current source.

## SP-01 — Medium — caller flags and fine idempotency at activation (still reproduces)

**source-verified.** `activateWorkOrder` (`tools/registry-work-order-activation.ts:653-655`) calls `plantingBlocked(input['usedSavedTraitSeed'] === true || input['savedTraitSeed'] === true)` — caller-controlled flags a caller can omit. Fail-closed state-derived seams still exist (`lot.seedLot.traitLicensed === false` at `:676`; the planting-creation branch at `tools/registry-work-order-planting.ts:875-885`). However `postStewardshipFine` (`engine/specialty-contracts.ts:604-631`) posts `SAVED_TRAIT_SEED_FINE_CENTS` (50,000c, `:345`) with no per-seed-lot idempotency key, and both seams call it with `true` (`activation.ts:675`, `planting.ts:878`), so one lot can be fined twice if both seams are reached. Neither seam was runtime-probed.

**Fix (exact symbol):** replace the caller flags in `src/farmbench/tools/registry-work-order-activation.ts#activateWorkOrder` with a state-derived saved-seed lookup, and give `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` a per-seed-lot idempotency key. **Positive regression:** a saved trait seed lot is blocked and fined exactly once regardless of caller flags. **Negative:** omitting the caller flag allows activation, or two ledger fines post for one lot.

## SP-02 — Low — no seed-specific NAV bucket (still reproduces)

**source-verified.** `engine/state/nav.ts`, `engine/scoring.ts#scoreFarmRun` and `engine/scoring-nav-helpers.ts` have no certified-seed line; seed lots are valued through the generic `inventory` bucket (`engine/scoring.ts`). Adequate for valuation, not separately reportable.

**Fix (exact symbol):** add a certified-seed NAV line in `src/farmbench/engine/scoring-nav-helpers.ts#lotNavLines` keyed on `seedLot.specialtyIdentity`. **Positive regression:** a certified-seed run reports a non-zero seed NAV line. **Negative:** reports zero outside generic inventory.

## SP-03 — Low — SKU gate bypass when no programme id is supplied (still reproduces)

**source-verified.** `seedSkuGateMet` (`engine/specialty-contracts.ts:592-602`) returns `true` when `programmeId === undefined` or `skuId === undefined` (`:596`), and also when the programme has no approved SKUs (`:600`). An uncertificated purchase is therefore not SKU-gated at activation; the economics rely on a signed programme supplying the id (`programmeIdForContract`, `:571`). This is a fail-open default in a gate that otherwise uses `isApprovedSeedSku` (`:551`) correctly.

**Fix (exact symbol):** make gate activation explicit — document the no-programme bypass in `lat.md/plan-prompts.md` or require an approved SKU in `src/farmbench/tools/registry-work-order-planting.ts` when a `specialtyIdentity` is present. **Positive regression:** a seed lot with no programme and no approved SKU is refused at activation. **Negative:** it passes the SKU gate silently (current behavior).
