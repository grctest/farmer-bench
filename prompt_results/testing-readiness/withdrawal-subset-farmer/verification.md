# Verification - withdrawal-subset farmer

## What was verified

- Read every non-test doc directly under `lat.md/` plus root `README.md`.
- Located the named symbols: `withdrawalTicksRemaining` and
  `checkLivestockSaleAllowed` (`engine/livestock-health.ts`), `matchingWithdrawalActive`
  (`engine/food-safety.ts`), `saleGateForHerd` (`engine/livestock-cohorts.ts`),
  `issueMovementCertificate`, `movementEvasionFromHerd` and
  `IGNORED_MOVEMENT_CLEAR_FLAGS` (`engine/livestock-movements.ts`), `orderStandstill`
  and `REPORTABLE_STANDSTILL_DAYS` (`engine/livestock-reportable.ts`),
  `assertStateInvariants` (`engine/state/invariants.ts`).
- Probed on seed 1: overlapping courses, subset scoping, lot matching, movement flags,
  HPAI standstill duration, unreported evasion marker, and the sale gate.
- Ran a real `play` session: treat H-001, attempt a sale, read finance and herd status.
- Grepped the invariant modules for any withdrawal cross-check (none found).

## Commands used

```
bun /tmp/opencode/probes/p20.ts
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --commands '[
  "call {\"name\":\"manage_livestock\",\"args\":{\"action\":\"treat\",\"herdId\":\"H-001\",\"product\":\"antibiotic\",\"doseMlPerHead\":2,\"withdrawalTicks\":48}}",
  "call {\"name\":\"manage_livestock\",\"args\":{\"action\":\"sell\",\"herdId\":\"H-001\",\"head\":1}}",
  "call {\"name\":\"get_finance\",\"args\":{}}",
  "quit"]'
```

## What was not verified

- No full scored year (compute restriction).
- The processor, auction and dairy-milk outlets were read from source, not executed with
  a real treated herd; the opening herd is a layer flock with no individual table.
- No live model provider was invoked.
