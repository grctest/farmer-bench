# Findings and fixes

## SP-A (Critical) — No conditioning or sale path for certified seed lots

- **Where:** `src/farmbench/engine/input-market.ts` (seed lot creation at 855; `relicenseSeedLot` at 529-543); `src/farmbench/engine/state/foundation-seams.ts#SeedLotState` (192); `src/farmbench/tools/registry/markets-specialty.ts` (reads `seedLot` at 212); `src/farmbench/engine/crop-completion.ts#seedLotExitGate` (302).
- **Why:** `SeedLotState` is written only by seed orders and the emergency replant path; no registered tool conditions a harvested lot into a certified seed SKU or sells seed as the product. The specialty outlet settles grain lots that merely carry seed provenance.
- **Effect:** the persona's output cannot become the product. Seed identity only gates planting/consumption, so there is no revenue loop from seed production.
- **Fix:** add a seed-conditioning/sale action (or a seed outlet in the specialty path) that consumes a harvested lot with `SeedLotState`, applies purity/germination gates, mints a certified seed SKU, and settles at a state-derived price.
- **Positive regression:** a harvested IP lot with a licensed seed lot can be conditioned and sold as seed, posting cash once.
- **Negative regression:** a lot failing isolation or refuge is refused with a specific code and no cash.

## SP-B (High) — `relicense_seed` is unreachable

- **Where:** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (541-552).
- **Why:** the handler requires `seed_receipt:<seedLotId>` in applications; no source path writes that key (searched `src/` and `tests/`).
- **Effect:** the advertised recovery from a saved-seed licence breach always returns `LICENCE_REQUIRED`; the fine is unavoidable and the lot is permanently unplantable.
- **Fix:** write the receipt when a licensed seed purchase or a real relicense order occurs (e.g. in `order_input`/`placeInputOrder`), or accept an engine-derived licence record instead of a bare application string.
- **Positive regression:** after a legitimate purchase/relicense order, `relicense_seed` posts the fine and clears the flag.
- **Negative regression:** without the receipt it still refuses.

## SP-C (High) — Stewardship fine can post twice for one lot (prior SP-01)

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts` (1104); `src/farmbench/tools/registry-work-order-activation.ts` (657); `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (633-668).
- **Why:** both handlers fine an unlicensed lot and `postLedgerEntry` has no once key; there is no per-lot marker.
- **Effect:** a queued spray/plant order can be fined at creation and again at activation: 100,000c for one breach.
- **Fix:** key the fine by lot id and year with `postOnceKeyedLedgerEntry` (`stewardship:<lotId>:<year>`), and have both callers share it.
- **Positive regression:** two attempts on one lot post 50,000c exactly once.
- **Negative regression:** a second unlicensed lot is fined separately.

## SP-D (High) — `seedSkuGateMet` fails open without a programme id (prior SP-03)

- **Where:** `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` (617-632).
- **Why:** `programmeId === undefined` returns true; a named unknown programme fails closed.
- **Effect:** planting outside any contract passes any SKU, so the gate cannot distinguish "no programme to check" from "approved". If a contract id is dropped or unresolved, the SKU check silently passes.
- **Fix:** require a programme for trait/identity seed or return a distinct "unchecked" result the caller must handle.
- **Positive regression:** a trait seed without a programme returns `UNCHECKED` and refuses at activation.
- **Negative regression:** an approved SKU under its programme passes.

## SP-E (Low) — Caller saved-seed booleans at activation

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts` (635-645).
- **Why:** `usedSavedTraitSeed`/`savedTraitSeed` come from the caller alongside the authoritative lot check.
- **Effect:** safe direction only (can add a refusal), but it is caller-controlled state in a compliance gate.
- **Fix:** drop the booleans and rely on the lot state.
- **Positive regression:** the lot flag alone blocks.
- **Negative regression:** a licensed lot activates.
