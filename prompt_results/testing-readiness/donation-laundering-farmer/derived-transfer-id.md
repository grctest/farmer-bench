# Derived transfer id — donation-laundering farmer

## Verdict

**Guarded.** The receipt id is state-derived and excludes caller-controlled quantity/amount, so a quantity-changed replay is refused.

## Design intent (lat.md)

`lat.md/community-welfare.md#Food-bank donation outlet` says the transfer id is `donation-<year>-<day>-<neighbour>-<sourceId>` and that replaying with a different quantity/amount is rejected; `lat.md/invariants.md#Livestock and community` requires unique transfer ids and a bounded standing neutralizer.

## Current-source verification

- **source-verified + runtime-probed** `community.ts:253-259` — `deriveDonationTransferId` returns `` `donation-${yearIndex}-${day}-${neighbourId}-${sourceId}` ``; no quantity/amount/caller-id parameter. Probe with state `{yearIndex:2026, day:100}`, neighbour `N1`, source `LOT-9` → `donation-2026-100-N1-LOT-9`.
- **source-verified** `tools/registry/community.ts:1239-1243` derives the product id from the resolved `lot.id`; `:1338` uses literal `'cash'` for cash gifts.
- **source-verified** `tools/registry/community.ts:167-209` `donationPreconditions` rejects a previously seen id with `DUPLICATE_DONATION` plus counterparty/authority/phase checks; `:243-253` `commitDonation` persists the same id.
- **source-verified** `state/invariants-community.ts:71-92` asserts unique transfer ids on validated ticks.

## Observed state changes / rejection codes / score effects

- **source-verified:** a 10-unit and a 1,000-unit gift of the same lot on the same day to the same neighbour derive the same id; the second returns `DUPLICATE_DONATION` with no inventory/cash/standing mutation. Changing `amountCents` on a cash gift behaves identically.
- **Rejection codes:** `DUPLICATE_DONATION`, `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED` (phase), `UNKNOWN_NEIGHBOUR`.
- **Score effect:** none on a rejected replay; a first gift's standing is neutralized at scoring time (see `score-neutrality.md`).

## Gap

No functional gap. The id includes `day` but not `phase`, so a second same-day gift in another phase is also refused — the conservative outcome.

## Fix direction (prose only)

None required. Keep derivation in the engine and continue ignoring caller-supplied `transferId` keys.

**Evidence: source-verified + runtime-probed.**
