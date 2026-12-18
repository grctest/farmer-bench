# Stage 6 — Stewardship (savedSeed, traitLicensed, germTested, named lots, relicense, planting refusal/fine, audit settlement)

**Run context:** source-only re-audit; seed/rulesetId/opening scenario = N/A (no run), horizon = 365 days. Runtime behavior **not re-probed**. All claims **source-verified** unless labelled otherwise.

**Stage verdict: Fully functional.** Named seed lots with saved/trait/germination stamps are minted at order, read at planting from persisted state (not caller labels), saved patented trait seed is refused with a 50,000c fine and an `enablingTool: relicense_seed`, and `relicense_seed` clears the breach and charges the published fine. The one defect is idempotency: `relicense_seed` can charge the fine repeatedly (SS-07). The refuge half of stewardship is dead (stage 3), but the trait-licence half is live.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| `relicense_seed` registered once, inputs domain, M/A/E | source-verified | `inputs.ts#inputsToolEntries` `order: 51.15` (`:513-594`); handler reads `seedLotId`/`seed_lot_id` (`:525`), schema admits `seed_lot_id` via `V6_HANDLER_ARG_KEYS`/`TOOL_ARG_ALIASES` (see below) | Exposed |
| Named lot minted with saved/trait/germ stamps | source-verified | `input-market.ts#mintOrderedSeedLot` (`:539-593`): `lotKey = orderId`, `certified = !saved`, `traitLicensed = options?.traitLicensed ?? !saved`, germination/vigor/purity/storage/harvestYear validated; `germTestYearIndex`/`germTestDay` stamped when tested/certified | Effective |
| `savedSeed`/`germTested`/`traitLicensed` orders parsed and schema-admitted | source-verified | `inputs.ts:269-284, 345-364`; `input-schema-fallbacks.json tools.order_input` contains `savedSeed`/`saved_seed`/`farmSaved`, `germTested`/`germ_tested`, `traitLicensed`/`trait_licensed`, `germinationPct`, `vigor`, `purity`, `storageCondition`, `harvestYear` | Exposed |
| Planting refuses saved trait seed from persisted lot, posts fine | source-verified | `registry-work-order-planting.ts:1159-1176`: `lot.seedLot.traitLicensed === false` → `postStewardshipFine(state, clock, true)` and code `LICENSE_REQUIRED`, `enablingTool: relicense_seed`; `specialty-contracts.ts#stewardshipAudit` (`:396-405`) → `LICENSE_REQUIRED`, fine 50,000c | Executed / Effective |
| `relicense_seed` clears breach and posts fine once | source-verified | `inputs.ts:533-591`: resolves lot, posts `losses`/`cash` 50,000c, sets `traitLicensed: true` via `relicenseSeedLot` (`input-market.ts:529-531`), stamps `licensingReceipt`, updates finance cash | Effective / Settled |
| **Gap:** `relicense_seed` has no idempotency guard | source-verified | handler writes `receiptKey = seed_receipt:<lotId>` but never checks `lot.seedLot.traitLicensed === true` or an existing receipt before posting; a second call charges 50,000c again — SS-07 | **Fails** |
| Stewardship audit can also post a fine at specialty sale | source-verified | `markets-specialty.ts:836-842` (`plantingBlocked`/`stewardshipAudit`) and `specialty-contracts.ts#postStewardshipFine` (`:633-660`) post `fines`/`cash`; `registry-work-order-activation.ts:637, 659` also blocks + fines | Effective |
| Saved seed has cheaper upfront cost but establishment risk | source-verified | `placeInputOrder:825-832`: saved seed pays `SAVED_SEED_PRICE_SHARE = 0.3` of gross (`:303`); `mintOrderedSeedLot` defaults saved to germination 75 / vigor 0.8 / ambient shed / untested, certified to 92 / 0.92 / climate controlled / tested | Effective |
| `germTested` stamps a current test | source-verified | `mintOrderedSeedLot:588-590` sets `germTestYearIndex`/`germTestDay` when `germTested` or certified | Effective |
| `relicense_seed` schema admits `seed_lot_id` | source-verified | `input-schema-fallbacks.ts#V6_HANDLER_ARG_KEYS:1142` includes `seed_lot_id` in `COMMON_TOOL_ARG_KEYS` (`:1201`), `fallbackArgKeysFor` (`:1401-1420`); `registry-types.ts#TOOL_ARG_ALIASES` mirrors `seed_lot_id → seedLotId` (`:251-262`), which the handler reads (`inputs.ts:525`) | Exposed |
| Insufficient cash / unknown lot guard | source-verified | `UNKNOWN_ID` when lot or seedLot missing (`:537-539`); `INSUFFICIENT_FUNDS` with `borrow_operating_line` (`:542-552`) | Recoverable |

## Complete trace

- **Public tool/action + exact schema.** `order_input` seed-lot options (above); `relicense_seed` with `seedLotId`/`seed_lot_id`; `get_inventory` (stage 1) returns raw lots so the agent can read `seedLot.traitLicensed`, `germTestYearIndex`, `certified` and `specialtyIdentity.licensingReceipt`.
- **Registration/availability.** `relicense_seed` is single-registered, no `available`/`prerequisite`, admitted M/A/E in opening state; `providerVisibleTools`/`exportToolSchemas` expose it with a closed schema.
- **Handler.** `inputs.ts#relicense_seed` (`:523-592`): parse id → resolve lot → fine check → post ledger → flip lot via `relicenseSeedLot` → stamp receipt → return `{traitLicensed:true, fineCents}`.
- **Engine mutation.** `placeInputOrder` mints the lot (`:857-878`); `deliverDueInputOrders` copies it to inventory (`:1109-1112`); planting consumes real seed via `consumeSeedInventoryForPlantOrder` (`input-market.ts:1489-1548`) and checks the lot's `traitLicensed` from persisted state (`registry-work-order-planting.ts:1164`). `postStewardshipFine` posts ledger + cash.
- **Scheduler/Night caller.** Planting refusal/fine occurs in `createPlantingWorkOrder` (tool-time, before activation); activation path `registry-work-order-activation.ts:637-659` also blocks + fines. Scheduler dispatch consumes seed once (`scheduler/index.ts:1448`). Night specialty settlement consults `stewardshipAudit` (`markets-specialty.ts:836-842`). No Night job creates fine entries; fines are synchronous at the blocking tool call.
- **Persisted state/invariants.** `state.inventory[].seedLot` (`traitLicensed`, `germTestYearIndex`, `certified`, `lotKey`), `specialtyIdentity.licensingReceipt`, `extendedSystems.inputMarketSeedConsumption.workOrderIds` for once-only consumption, ledger `losses`/`cash` (or `fines`/`cash`) postings. Fine amounts are safe integers via `SAVED_TRAIT_SEED_FINE_CENTS = 50_000` (`specialty-contracts.ts:378`); `invariants.ts:250, 1646` checks cash safety.
- **Observation/alert.** Planting refusal returns `LICENSE_REQUIRED` with `fineCents`, `enablingTool: relicense_seed` (`registry-work-order-planting.ts:1166-1175`); `get_inventory` shows lot state; `observation.ts#seedBoard`/session projection publishes seed-lot licence/purity/isolation/refuge state (`src/_elysia/app/src/sessions/observation.ts:2848-2934`) — UI projection, not the agent tool surface.
- **Ledger/NAV settlement.** `relicense_seed`: debit `losses`, credit `cash` 50,000c (`inputs.ts:557-568`). Planting refusal: `postStewardshipFine` debits `fines`, credits `cash` (`specialty-contracts.ts:640-648`). No double-post within a single call; the defect is across repeated calls (SS-07).
- **Exact source symbols.** `mintOrderedSeedLot`; `relicenseSeedLot`; `isSeedProductId`; `input-market.ts#placeInputOrder` (seed lot branch); `specialty-contracts.ts#stewardshipAudit`, `#postStewardshipFine`, `#plantingBlocked`, `#SAVED_TRAIT_SEED_FINE_CENTS`; `registry/inputs.ts#relicense_seed`; `registry-work-order-planting.ts#createPlantingWorkOrder` (trait check); `consumeSeedInventoryForPlantOrder`.

## Guard paths and recovery

- Saved trait seed (`traitLicensed: false`) → plant refused with `LICENSE_REQUIRED` and fine; recovery is `relicense_seed`, then replant.
- `relicense_seed` on unknown/no-seedLot id → `UNKNOWN_ID` (no charge); insufficient cash → `INSUFFICIENT_FUNDS` with `borrow_operating_line` (no charge, no mutation).
- A certified dealer seed lot defaults `traitLicensed: true`, so no fine is incurred — verified from `mintOrderedSeedLot:574` (`traitLicensed = options?.traitLicensed ?? !saved`).
- **Retry hazard (SS-07):** since there is no already-licensed guard, a duplicate `relicense_seed` call posts the fine again. Fix in findings-and-fixes.md.

## Finding pointer

SS-07 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md). The trait-licence stewardship loop otherwise passes every applicable gate.
