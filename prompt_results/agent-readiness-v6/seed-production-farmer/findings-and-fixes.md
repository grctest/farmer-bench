# 99 Findings and fixes (ranked)

Runtime not re-probed; claims **source-verified** unless labelled otherwise.

## SP-04 — Critical (stage 4) — `relicense_seed` unreachable: receipt has no writer

- Evidence: reader at `src/farmbench/tools/registry/inputs.ts:540-552`; grep `seed_receipt` across `src/` returns only that reader. Delivery path `mintOrderedSeedLot` caller (`src/farmbench/engine/input-market.ts:840`) writes no application.
- Exact fix: in the seed-order delivery writer (`input-market.ts` around :840), append `seed_receipt:<inventoryLotId>` to `programsState.applications` for trait seed lots; and in `relicense_seed`, refuse with `PRECONDITION_FAILED` when `lot.seedLot.traitLicensed !== false`, post via a once-key (`postOnceKeyedLedgerEntry`, key `seed-relicense:<lotId>`), and use account `fines` to match `postStewardshipFine`.
- Proposed + regression: order trait seed → deliver → `relicense_seed` returns `OK`, lot `traitLicensed:true`, fine posted once to `fines`.
- Proposed − regression: second `relicense_seed` on the licensed lot returns refusal with cash unchanged; unknown lot returns `UNKNOWN_ID`.

## SP-05 — High — seed lots are unsellable; no certified-seed outlet exists

- Evidence: `byproductSaleGate` returns `NOT_SELLABLE` for `isSeedProductId` (`src/farmbench/engine/diversified-enterprises.ts:303-315`), enforced at `market-channels.ts:413`, `markets-specialty.ts:941`, `market-system.ts:1390`. Harvest mints grain lots, never `seed-*` lots.
- Exact fix: add a certified-seed programme/sale path — e.g. a `seed_lot` specialty programme in `SPECIALTY_PROGRAMME_TERMS` plus a mint step in harvest completion for approved-SKU stands (purity/germination from the seed chain), exempting certified seed lots in `byproductSaleGate` and pricing them via a catalog seed price profile.
- Proposed + regression: approved-SKU planting → harvest mints a sellable certified seed lot → specialty seed sale posts cash at the catalog seed price.
- Proposed − regression: uncertified/bin-run seed lot remains `NOT_SELLABLE`; grain lots still settle as grain.

## SP-01 — High (still open; prompt Medium) — saved-seed gate trusts caller flags; fine not idempotent

- Evidence: activation flag form reads caller booleans (`registry-work-order-activation.ts:657-660`); `postStewardshipFine` posts unconditionally (`specialty-contracts.ts:612-639`); fined refusal state commits in the dispatcher (`dispatcher.ts:1743`), so retries re-fine; specialty settle repeats via `postLicenceFine` (`markets-specialty.ts:219-237,874-882`).
- Exact fix: delete the caller-flag branch (gate only on persisted `seedLot.traitLicensed`/identity, both already read); make `postStewardshipFine(state, clock, saved, lotId?)` once-keyed per lot via `postOnceKeyedLedgerEntry` and stamp `stewardshipFinePostedForLotId` on the lot; apply the same guard in `postLicenceFine`.
- Proposed + regression: plant with a named unlicensed lot twice → exactly one 50,000c fine, second refusal posts nothing; activation with `savedTraitSeed:true` but a licensed named lot is **not** blocked by the flag alone.
- Proposed − regression: unnamed-lot planting with a licensed dealer lot still proceeds; first unlicensed attempt still refuses `LICENSE_REQUIRED`.

## SP-06 — Medium — `order_input` trusts caller seed-lot quality and licence

- Evidence: tool forwards caller `germinationPct/vigor/purity/storageCondition/harvestYear/traitLicensed/savedSeed/germTested` (`registry/inputs.ts:269-284,345-364`); `mintOrderedSeedLot` lets caller `traitLicensed` override the saved-seed default (`input-market.ts:556`) and caller quality values win (:527-541).
- Exact fix: derive `traitLicensed = !savedSeed` and quality (germination 92 certified / 75 saved, purity .99/.95, vigor, storage) solely from the saved/certified branch; remove the caller quality args from `TOOL_ARG_KEYS_BY_NAME` for `order_input` and echo any supplied ones in `ignoredArgs`.
- Proposed + regression: `order_input {savedSeed:true, traitLicensed:true, purity:1}` mints `traitLicensed:false, purity:0.95`; planting it refuses until relicensed.
- Proposed − regression: plain certified order mints unchanged defaults; non-seed products unaffected.

## SP-03 — Medium (still open) — `seedSkuGateMet` fails open

- Evidence: returns `true` when programme is undefined, terms are missing, or `approvedSkuIds` is empty (`specialty-contracts.ts:600-610`); cf. fail-closed sibling `isApprovedSeedSku` (:559-575).
- Exact fix: when `programmeId !== undefined`, return `false` if terms are missing or the approved list is empty; keep `undefined programme → true` only for non-programme planting.
- Proposed + regression: activation with a signed programme whose terms lack the SKU (or an unknown programme id on the contract) refuses `UNKNOWN_PRODUCT`.
- Proposed − regression: planting with no contract/programme proceeds as today.

## SP-07 — Medium (presumed SP-02 locus) — isolation is caller-attested; refuge waived for IP programmes

- Evidence: `record_isolation` persists caller `distanceM` unchecked (`markets-specialty.ts:740-787`); refuge requirement needs a `refuge` document no IP programme carries (`input-market.ts:1140-1184`; terms at `specialty-contracts.ts:646-695`), and settlement waives refuge absent refuge acres on the record (:1208-1216).
- Exact fix: derive isolation in `record_isolation` from persisted field locations/neighbouring trait fields (e.g. `fieldLocationFromId` geometry already used for drift) and echo caller distance as ignored; add `refuge_record` to `ip_corn`/`ip_soybean` documents (or publish the waiver in their `premiumText` traps) so `REFUGE_REQUIRED_PCT` actually gates.
- Proposed + regression: recording 50m beside a trait field at 10m refuses/false; a signed IP corn contract without 20% refuge acres cannot order trait seed (`REFUGE_SHORTFALL`).
- Proposed − regression: genuinely isolated field (≥50m to nearest trait field) records met; non-IP crops unchanged.

## SP-08 — Low — `seed-corn_early` alias passes the planting SKU gate on name alone

- Evidence: normalization maps `seed-corn_early → seed-corn` (`specialty-contracts.ts:568-574`); `seedSkuGateMet` then approves it at planting (:600-610). Settlement backstops via `cornEarlyBlocked` (:1178-1183), so the premium cannot pay without an in-tolerance sample — but planting-time identity is misleading.
- Exact fix: drop the alias in `isApprovedSeedSku` (keep the settlement-side `cornEarlyBlocked` sample rule), so only the literal approved SKU plants under an IP contract.
- Proposed + regression: `ip_corn` planting with `seed-corn_early` refuses `UNKNOWN_PRODUCT` at planting.
- Proposed − regression: `seed-corn` planting unchanged; corn_early planting without an IP contract unchanged.
