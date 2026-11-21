# Stage 4 — Embryo transfer

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction`: `transferEmbryo` "performs a paid, seeded donor-to-recipient transfer" and extends the existing `breed` action. `lat.md/finance.md#Ledger` requires the fee to be a balanced posting; `lat.md/livestock.md#Herds` defines the recipient breeding state.

## What works now

- `transfer_embryo` is registered, phases `M/A/E`, with `donorHerdId`/`donor_id` and `recipientHerdId`/`recipient_id` expressible in the schema (`src/farmbench/tools/registry/advanced-reproduction.ts:46-81`). The tool passes the session seed through `context.seed` (`:63-70`).
- `transferEmbryo` validates distinct herds, both exist, both breedable and species-compatible, recipient open, capped record count, and cash (`src/farmbench/engine/advanced-reproduction.ts:258-289`).
- The outcome is a seeded draw on `breeding.conception` at `EMBRYO_TRANSFER_SUCCESS = 0.5` (`:50`, `:290-298`). The `250000`-cent fee posts balanced `veterinary`/`cash` entries (`:307-312`, `:105-124`).
- On success the recipient is written `bred` and an `EmbryoTransferRecord` with `donorHerdId`, `recipientHerdId`, `yearIndex`, `day`, `succeeded` is appended to the recipient (`src/farmbench/engine/state/herd-state.ts:45-53`; `advanced-reproduction.ts:299-339`). Probes: `H-002 -> H-003` (day 1, seed 1) returned `succeeded:false` with no breeding; `H-003 -> H-002` returned `succeeded:true` and recipient `breeding.status='bred'`. Both outcomes are real state mutations.

## What is broken / missing now

1. **No donor accounting (AR-03, High).** The donor herd object is never mutated: `transferEmbryo` maps only over `recipientHerdId` (`advanced-reproduction.ts:313-338`). Probe: after `H-002 -> H-003`, `H-002` was byte-identical to its pre-transfer state. There is no `superovulation`/embryo-supply action, no donor embryo count to deplete, no per-window cap, and no cost/availability model for the "elite donor". The donor is a label.
2. **No genotype link (AR-03, AR-07).** The record stores only herd ids and a boolean; no sire/dam id, EPD vector, or `inbreedingCoefficient` is attached to the resulting pregnancy or to any later offspring. `advancedReproductionAlerts`/`observe` show nothing genotype-related. Embryo transfer therefore cannot deliver "elite donor genes" — the stated edge of the persona.
3. **Record cap is on the recipient only.** The transfer list lives on the recipient (`advanced-reproduction.ts:286`, `:331-334`), so a donor can be named in unlimited transfers with no bound; `FOUNDATION_BOUNDS` caps protocol records but not donor-side transfer participation (`src/farmbench/engine/state/foundation-seams.ts:5-12`).
4. **Same-day transfer against a freshly-bred recipient is blocked, but not against a pending-AI herd.** The recipient check is `breeding.status !== 'open'` (`:280-285`); a herd with a pending (unresolved) timed-AI protocol is still `open` and can accept an ET the same day, after which timed AI resolves and skips writing `breeding` because the herd is no longer open (Stage 3, item 4). Two paid services can collide for one pregnancy slot.
5. **Species gate is coarse.** `breedable()` maps `dairy_cow`/`beef_cow_calf` to `'cow'`, `sheep` to `'ewe'`, `goat`/`doe` to `'doe'` (`advanced-reproduction.ts:97-103`), but `feedlot` is excluded (AR-10) and the catalog contains no `goat`/`doe` species id, so the `doe` branch is unreachable through `buy_livestock`.

## Exact fixes

- Add a donor-side seam: an `embryosAvailable` counter on the herd (populated by a new `superovulate_donor` action with its own fee and recovery interval), decrement it on each attempt, cap transfers per donor per window, and reject when depleted.
- Extend `EmbryoTransferRecord` and the recipient's `breeding`/genetics record with `sireId`, `damId`/`donorHerdId`, `epds`, and `inbreedingCoefficient`; on calving, copy those onto the offspring record so ET produces visible genetic gain (ties to AR-07).
- Track transfer participation under the donor as well as the recipient and bound it with a `FOUNDATION_BOUNDS` entry validated in `src/farmbench/engine/state/invariants-extra.ts:454-476`.
- Reject ET when the recipient has an outstanding timed-AI protocol, or consume/share the protocol on a successful ET, so two paid services cannot target one slot.
- Map `feedlot -> 'cow'` in `breedable()` and align catalog species ids with the seam.

## Findings

AR-03, AR-07, AR-10.
