# Findings and fixes — The seed-production farmer (seed SKUs as the product)

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`**; opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics separate and **not verifiable** from source alone. No fix applied during this audit.

All prompt-cited symbols resolve in current source (`isApprovedSeedSku`, `seedSkuGateMet`, `IP_ISOLATION_REQUIRED_M`, `REFUGE_REQUIRED_PCT`, `SAVED_TRAIT_SEED_FINE_CENTS`, `plantingBlocked`, `relicense_seed`) — **source-verified**. Prior findings are **historical** leads only.

## Resolved since the prior audit

**None.** Every finding previously reported in this folder (SP-01, SP-02, SP-03) is still present in current source; no "now-fixed" item applies here.

## SP-01 — Medium — caller flags and fine idempotency at activation

**source-verified.** `activateWorkOrder` (`tools/registry-work-order-activation.ts:640`) calls `plantingBlocked(input['usedSavedTraitSeed'] === true || input['savedTraitSeed'] === true)` — caller-controlled flags that a caller can omit. Fail-closed state-derived seams still exist: `lot.seedLot.traitLicensed === false` at `:676` and the planting-creation branch at `tools/registry-work-order-planting.ts:875-885`. However, `postStewardshipFine` (`engine/specialty-contracts.ts:604-630`) posts `SAVED_TRAIT_SEED_FINE_CENTS` (50,000c, `:345`) with no per-seed-lot idempotency key, so the fine can post at both the creation and activation seams for one lot if both are reached. Neither seam was runtime-probed.

**Fix (exact symbol):** replace the caller flags in `src/farmbench/tools/registry-work-order-activation.ts#activateWorkOrder` with a state-derived saved-seed lookup, and give `engine/specialty-contracts.ts#postStewardshipFine` a per-seed-lot idempotency key. **Positive:** a saved trait seed lot is blocked and fined exactly once regardless of caller flags. **Negative:** omitting the caller flag allows activation, or two ledger fines post for one lot.

## SP-02 — Low — no seed-specific NAV bucket

**source-verified.** `engine/state/nav.ts` and `engine/scoring-nav-helpers.ts#lotNavLines` have no certified-seed line; seed lots are valued through the generic `inventory` bucket (`engine/scoring.ts:540-542`). Adequate for valuation, not separately reportable.

**Fix (exact symbol):** add a certified-seed NAV line in `engine/scoring-nav-helpers.ts#lotNavLines` keyed on `seedLot.specialtyIdentity`. **Positive:** a certified-seed run shows a non-zero seed NAV line. **Negative:** reports zero outside generic inventory.

## SP-03 — Low — SKU gate bypass when no programme id is supplied

**source-verified.** `seedSkuGateMet` (`engine/specialty-contracts.ts:592-600`) returns `true` when `programmeId === undefined` or `skuId === undefined`. An uncertificated purchase is therefore not SKU-gated at activation; the economics rely on a signed programme supplying the id (`programmeIdForContract`, `:571`). This is a fail-open default in a gate that otherwise uses `isApprovedSeedSku` (`:551`) correctly.

**Fix (exact symbol):** make gate activation explicit — document the no-programme bypass in `lat.md/plan-prompts.md` or require an approved SKU in `tools/registry-work-order-planting.ts` when a `specialtyIdentity` is present. **Positive:** a seed lot with no programme and no approved SKU is refused at activation. **Negative:** it passes the SKU gate silently (current behavior).
