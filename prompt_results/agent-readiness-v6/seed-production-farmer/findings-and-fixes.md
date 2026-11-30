# Findings and fixes — the seed-production farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **None.** The prompt note confirms SP-01/02/03 all still reproduce; every cited symbol resolves in current source.

## Still open

### SP-01 — Medium — caller flags and fine idempotency at activation

**source-verified.** `activateWorkOrder` (`tools/registry-work-order-activation.ts`) calls `plantingBlocked(input['usedSavedTraitSeed'] === true || input['savedTraitSeed'] === true)` — caller-controlled flags a caller can omit. Fail-closed state seams remain (`lot.seedLot.traitLicensed === false`), but `postStewardshipFine` (`engine/specialty-contracts.ts`) posts `SAVED_TRAIT_SEED_FINE_CENTS` with no per-lot idempotency key and both seams call it, so one lot can be fined twice.

**Fix (exact symbol):** replace caller flags in `src/farmbench/tools/registry-work-order-activation.ts#activateWorkOrder` with a state-derived saved-seed lookup and give `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` a per-lot idempotency key.

**Positive regression:** a saved trait seed lot is blocked and fined exactly once regardless of caller flags; **Negative regression:** omitting the caller flag allows activation, or two fines post for one lot.

### SP-02 — Low — no seed-specific NAV bucket

**source-verified.** `engine/state/nav.ts`, `engine/scoring.ts#scoreFarmRun` and `engine/scoring-nav-helpers.ts` have no certified-seed line; seed lots are valued through generic `inventory`.

**Fix (exact symbol):** add a certified-seed NAV line in `src/farmbench/engine/scoring-nav-helpers.ts#lotNavLines` keyed on `seedLot.specialtyIdentity`.

**Positive regression:** a certified-seed run reports a non-zero seed NAV line; **Negative regression:** reports zero outside generic inventory.

### SP-03 — Low — SKU gate fails open with no programme id

**source-verified.** `seedSkuGateMet` (`engine/specialty-contracts.ts:592-602`) returns `true` when `programmeId` or `skuId` is undefined, and when the programme has no approved SKUs. An uncertificated purchase is not SKU-gated at activation.

**Fix (exact symbol):** make gate activation explicit — require an approved SKU in `src/farmbench/tools/registry-work-order-planting.ts` when a `specialtyIdentity` is present.

**Positive regression:** a seed lot with no programme and no approved SKU is refused at activation; **Negative regression:** it passes the SKU gate silently (current behavior).

