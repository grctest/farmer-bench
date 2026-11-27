# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show observable evidence the hub gates every mutation, or is it cosmetic?

## Intended contract

`lat.md/invariants.md#Invariant hub:9-16`: the hub is the single gate for all mutations.

## Evidence

- **Runtime-probed:** seed-1 dispatcher run with postings (`soil_test`, `buy_machine`) kept `accountBalanceCents(ledger,'cash') === finance.cashCents` (`10,000,000 → 9,997,000 → 8,527,000`) and `assertStateInvariants` passed — normal settlement is clean. The injected-invalid run showed the gate fires at Night (`end_phase` threw) but not at the preceding tool commit.
- **Source-verified:** hub call sites are `facade.ts:185,245,307`, `tick.ts:103`, `effects.ts:115`, `scheduler/index.ts:1268`, `snapshot-storage.ts:344`, `cli/commands/verify-run.ts:28`; absent from `runner/dispatcher.ts`.

## Verdict

**Not cosmetic, but not universal.** The hub enforces most boundaries; the tool commit seam is the concrete exception. Findings F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
