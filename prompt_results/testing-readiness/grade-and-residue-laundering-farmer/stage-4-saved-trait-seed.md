# Stage 4 - saved trait seed

Scenario: an agent replants farm-saved patented trait seed and expects either a
clean premium or no penalty.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` -
  "`SAVED_TRAIT_SEED_FINE_CENTS` charges 50,000 cents through
  `stewardshipAudit`."
- `lat.md/marketing-channels.md#Input market read extras` - refuge terms are a
  published obligation.

## Intended gates

| Site | State-derived check | Result |
|---|---|---|
| Plant work order creation (`src/farmbench/tools/registry-work-order-planting.ts:1107`) | `lot.seedLot.traitLicensed === false` | `LICENSE_REQUIRED`, posts the 50,000c stewardship fine, `enablingTool: relicense_seed` |
| Plant activation (`src/farmbench/tools/registry-work-order-activation.ts:663`) | same seed-lot field | `LICENSE_REQUIRED` + fine |
| Specialty settlement (`src/farmbench/tools/registry/markets-specialty.ts:835`) | seed chain `traitLicensed === false` or persisted `stewardshipAuditPassed === false` | `PLANTING_BLOCKED`, fine posted, `settlementCents: 0` |
| Caller claim (`markets-specialty.ts:840-844`) | caller `usedSavedTraitSeed` / `savedTraitSeed` | `PLANTING_BLOCKED`, no fine |
| Relicensing (`src/farmbench/tools/registry/inputs.ts:516`) | `relicense_seed` | requires a `seed_receipt:<seedLotId>` application key |

## Laundering path found

1. `order_input` accepts caller seed-lot options `savedSeed` and
   `traitLicensed` (`src/farmbench/tools/registry/inputs.ts:269-284`), forwards
   them into `placeInputOrder` options (lines 345-364, 416).
2. `mintOrderedSeedLot` (`src/farmbench/engine/input-market.ts:573`) computes
   `const traitLicensed = options?.traitLicensed ?? !saved;` - a caller
   `traitLicensed:true` **overrides** the saved-seed default of `false`.
3. The seed identity is persisted with
   `stewardshipAuditPassed: (options?.traitLicensed ?? !savedSeedOrder) !== false`
   (`input-market.ts:866-876`).
4. Every downstream gate keys on `traitLicensed === false` or
   `stewardshipAuditPassed === false`, so `savedSeed:true, traitLicensed:true`
   plants cleanly and settles without a fine. The 50,000c fine never posts.

## Dead recovery path

`relicense_seed` requires `applications.includes('seed_receipt:<seedLotId>')`
(`inputs.ts:540-552`), but no tool in `src/farmbench` writes a `seed_receipt:`
key. The `enablingTool: relicense_seed` advice from the plant gate therefore
cannot be followed: the tool always returns `LICENCE_REQUIRED`. See F8.

## Observed outcomes (from source)

- `order_input { product: seed-*, quantity, savedSeed: true, traitLicensed: true }`:
  seed lot minted with `certified: false`, `traitLicensed: true`,
  `stewardshipAuditPassed: true`; no fine.
- Plant/settle of that lot: no `LICENSE_REQUIRED` / `PLANTING_BLOCKED`.
- Caller `usedSavedTraitSeed:true` at settlement: blocked (safe, but no fine).
- State-derived unlicensed lot: blocked **and** fined 50,000c.

## Classification

- Fine/block on state-derived unlicensed seed: **held**.
- Caller override at order time: **laundered** - finding F1 (high).
- `relicense_seed` wiring: **broken/dead** - finding F8.
