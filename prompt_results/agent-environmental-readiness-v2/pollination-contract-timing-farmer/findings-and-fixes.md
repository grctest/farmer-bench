# Findings and fixes - pollination contract timing

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Contract acceptance relocates hives for free

- Evidence: `src/farmbench/tools/livestock/registry-apiary-contracts.ts` accept path (lines 430-500) assigns living colonies to the contract with no move, transport cost or `hiveMoveStress`; delivery at settlement only requires the colonies to be alive at the target field. The prompt's caveat records this.
- Impact: the main cost of fulfilling a contract (moving hives) is absent, so the agent can earn full fees with no logistics.
- Fix: require contracted colonies to be sited at/near the target field, or book a real hive move (cost + `hiveMoveStress`) at acceptance; reject delivery from distant hives.

## Medium

### M1. Offer ids embed mutable GDD-derived days

- Evidence: `pollinationOffers` builds `POLL-${yearIndex}-${window.fieldId}-${window.startDay}-${window.endDay}` (line 178) and `POLL-${yearIndex}-${startDay}-${endDay}` (line 196) from GDD-projected days; `pollinationOfferKey` is only a fallback matcher.
- Fix: use a stable `(year, field, crop, revision)` id and carry the projected window as data.

### M2. No-stand fallback can create a speculative offer

- Evidence: the nectar-season fallback at line 196 runs without a stand.
- Impact: accepting it cannot yield bloom overlap, so it settles at the 25% booking share for zero service.
- Fix: suppress it, or mark it `settlement: 'booking-only'` and price it as such.

### M3. Bloom overlap is not projected before acceptance

- Evidence: the offer window is GDD-projected once; overlap days are only counted at settlement.
- Fix: publish expected overlap days (from stageForGdd and the projection) on each offer and re-quote daily.

## Low

### L1. Colony selection is arbitrary

- Evidence: `.slice(0, hiveCount)`.
- Fix: rank by siting quality and distance.

### L2. Fee-factor modifiers are not itemised

- Evidence: settlement returns a summary string, not the factor terms.
- Fix: return `{bloomFactor, forageScale, coordination, feeFactor}` on the contract settlement.

## Checked and working

- Offers are GDD-projected from sensitive-crop stands with real start/end days.
- Contracts persist, reserve colonies, and are excluded from harvest while rented.
- Settlement requires actual flowering overlap and delivered colonies; no overlap pays the booking share.
- The invariant re-derives settlement cents from kind and fee factor.
- Deposit/refund/settlement cash legs are once-keyed.
