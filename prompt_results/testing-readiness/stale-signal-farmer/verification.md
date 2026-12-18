# Verification - stale-signal farmer

## Verified

- Source: `market-advice.ts`, `info-network.ts`, `info-sensors.ts`, `info-state.ts`,
  `rng.ts`, `tools/registry/info-advice.ts`, `tools/registry/markets-tool-sell-spot.ts`,
  `tools/tool-codes.ts`.
- Runtime, seed 1, play CLI (`bun src/farmbench/cli.ts play --seed 1 ...`):
  - forged `signalRef` -> `NOT_FOUND` (`rawCode: UNKNOWN_ID`);
  - real but undelivered ref -> `NOT_FOUND`;
  - delivered ref -> `OK` (value 454.54, band 170.5); sale passes the signal gate then
    fails on missing inventory;
  - expiry day 5 -> `OK`; day 6 -> `STALE_ADVICE`.
- Runtime, seed 1, programmatic play loop: pending `price` and `yield` requests from
  `market_analyst` shared `noise = -0.2796550085290731` and `fidelity = 0.5`
  (probe script in scratch space, not committed).
- Arithmetic: the published band 170.5 equals
  `ceil(((0.1 + 0.4) * 454.54 * 1.5 * 0.5) * 4) / 4`.

## Not verified

- No successful advice-led *sale* was executed: the seed-1 farm starts with no crop
  inventory, so the cap was checked in source and the multiplier function rather than
  on a settled ledger entry. Runtime not re-probed for the final cents of a capped sale.
- Sensor stacking was checked in source; no sensors were purchased at runtime.
- No live model provider was invoked.

## Commands used

```
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script <advice-probe.txt>
bun /tmp/opencode/advice-noise-probe.ts
```
