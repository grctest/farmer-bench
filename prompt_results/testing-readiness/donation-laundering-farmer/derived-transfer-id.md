# Derived transfer id — donation-laundering farmer

## Verdict

**Guarded.** The receipt id is derived from state and the resolved source lot; caller-controlled quantity/amount is not part of it, so a quantity-changed replay is refused.

## Design intent (lat.md)

- `lat.md/community-welfare.md#Food-bank donation outlet` (`:21-23`) says receipts are keyed by an engine-derived id and that "the transfer id is `donation-<year>-<day>-<neighbour>-<sourceId>`, so replaying a gift with a different quantity or amount is still rejected".
- `lat.md/invariants.md#Livestock and community` (`:27-29`) requires unique transfer ids and a bounded standing neutralizer.

## Source verification (source-verified)

- `src/farmbench/engine/community.ts:248-259` — `deriveDonationTransferId(state, neighbourId, sourceId)` returns `` `donation-${state.clock.yearIndex}-${state.clock.day}-${neighbourId}-${sourceId}` ``. There is no `quantity`, `amount` or caller-id parameter.
- `src/farmbench/tools/registry/community.ts:1239-1243` — product branch derives the id from the resolved `lot.id`; `:1338` cash branch derives it with literal `'cash'`.
- `src/farmbench/tools/registry/community.ts:167-209` — `donationPreconditions` rejects an ineligible counterparty (`INVALID_COUNTERPARTY`), unauthorized operator (`NO_AUTHORITY`), wrong phase (`INTAKE_CAPACITY_EXCEEDED` with `enablingTool: 'end_phase'`), and a transfer id already present in `foodBankIntakeOf(state).donations` (`DUPLICATE_DONATION`).
- `src/farmbench/tools/registry/community.ts:243-253` — `commitDonation` appends the `DonationRecord` with that same id, so the receipt is durable.
- `src/farmbench/engine/state/invariants-community.ts:71-92` — `assertFoodBankIntake` requires unique transfer ids and caps receipts; reached from `state/invariants.ts:45,157`.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** a 10-unit gift and a 1,000-unit gift of the same lot on the same day to the same neighbour produce the identical transfer id; the second call returns `DUPLICATE_DONATION` and performs no inventory, cash or standing mutation. Changing `amountCents` on a cash gift has the same effect (id uses `'cash'`).
- **Rejection codes:** `DUPLICATE_DONATION` (replay), `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED` (phase), `UNKNOWN_NEIGHBOUR`.
- **Score effect:** none on a rejected replay; a successful first gift's standing is neutralized in scoring (see `score-neutrality.md`).

## Gap

No functional gap. The id includes `day` but not `phase`; a second, smaller gift of the same lot in the afternoon of the same day is also refused, which is the conservative outcome.

## Fix direction (prose only)

None required. Keep the derivation in the engine and continue to reject caller-supplied `transferId` keys by ignoring them (they are not read by either handler branch).
