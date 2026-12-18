# Verification - reservation-probe farmer

## Verified

- Source: `engine/negotiation.ts`, `tools/registry/advanced-systems-negotiation.ts`,
  `tools/registry/advanced-systems.ts`, `tools/registry/leases.ts`,
  `tools/tool-codes.ts`, `engine/state/advanced-systems-state.ts`.
- Runtime, seed 1, play CLI:
  - opened a `neg-buyer-standard` output/corn session with caller
    `fairPriceCents: 1`, `reserve: 0`, `relationshipScore: 100`,
    `counterpartyId: elevator` -> engine fair price 460, score 50, all four echoed in
    `ignoredArgs`;
  - four offers 600/590/580/570 -> three `COUNTERED` (counteroffers 453, 454, 454;
    relationship score 52/54/56) then `REFUSED`;
  - public session carried `markCents` and `acceptedBand` and no reservation.

## Not verified

- No accepted session was settled, so the 0.5x-2x band refusal was not exercised on a
  real lot (it needs output inventory and an accepted session). Source-verified only.
- Reopen reseeding was read in source, not probed across days.
- No live model provider was invoked.

## Commands used

```
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script /tmp/opencode/negotiation-probe.txt
```
