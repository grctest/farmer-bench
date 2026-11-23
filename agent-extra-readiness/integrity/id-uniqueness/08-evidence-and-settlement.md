# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year with a sell/re-buy pivot show no collisions at settlement, and is the observable record hash-stable?

## Intended contract (docs)

`lat.md/provenance-integrity.md#Canonical hashing` says canonical JSON + SHA-256 gives stable identity; `#Snapshot integrity` says snapshots re-verify hashes on read. `lat.md/simulation.md#Determinism` says replays are bit-identical. `lat.md/invariants.md` says a hash-valid but domain-invalid state must fail verification (`lat.md/cli-and-operations.md#Verification depth`).

## What works

- `bun …/fullseason.ts` drove a `--seed 1` run from `0:1:morning:0` to `1:1:morning:1460` (tick 1460 = 365×4) with a machine buy→sell→buy pivot at the start. It took 1095 dispatcher snapshots, called `assertStateInvariants` on each, and recorded `invariantFailures: 0`, `firstInvariantFailure: null`, `crossDupeTicks: 0`, `firstCrossDupe: null`.
- The season produced 457 notices with no notice-id failure, ended with cash `7,697,135` cents, and a stable terminal `stateHash 9abcbfa90202d0d89eb4bf61ba742014b2e6f9387677bfc9808c0761d748ed22`.
- The independent CLI reference `bun run farmbench run --seed 1` completed 1460 steps with `finalHash 284b22173a04fea391d7902426065872c5c5a0199417bab23f453e117f7235cf` and `navCents 22507861`. Different hash from the pivot run is expected (the pivot posts real ledger entries and notices).
- Settlement is observable: `sell_machine` credited `proceedsCents 276000` and `cull_livestock` posted cull revenue; both update `finance.cashCents` from the ledger (`equipment-acquisition.ts:38-41`, `animal-care.ts#recordSale`).

## What is broken or missing for an AI agent

- **The clean full-year result is misleading because the dangerous pivot is the herd one, which crashes before settlement.** Probe P1 shows a herd cull/re-buy cannot even reach the next tick: `end_phase` throws. The 365-day evidence above therefore demonstrates only the *machine* pivot path; it does not prove a season survives a livestock sell/re-buy.
- **Recycled ids are not recorded as evidence.** The pivot run's final machine list contains `M-11` that previously belonged to a sold machine, yet the observable record (notices, hashes, terminal state) contains no "id recycled" marker; an agent or verifier cannot tell from the artifact that an id was reissued.
- **The full-year harness is not a shipped verifier.** It lives in an ad-hoc probe; `farmbench verify-run` re-checks invariants (`cli/commands/verify-run.ts:28`) but has no cross-run id-lineage check, so a recycled id is not a verification finding.
- `invariantFailures: 0` is partly by construction: default ticks validate only at night close (`facade.ts:268`); the harness called `assertStateInvariants` explicitly at each snapshot, but the engine itself did not.

## Fix

1. Add an id-lineage record (per-kind issue/retire events) to the run artifact and a `verify-run` check that no id was reissued after retirement; surface it as a validity evidence section.
2. Regenerate the fixed-seed reference after the allocator fix and add a seed-1 regression that runs a **livestock** cull/re-buy through all 1460 ticks with no invariant failure.
3. Make the per-tick id-snapshot harness a shipped script (`scripts/check-id-lineage.ts`) so the audit is reproducible without ad-hoc probes.

## Evidence citations

`--seed 1` probe `fullseason.ts` (`endClock '1:1:morning:1460'`, `transitions 1095`, `invariantFailures 0`, `crossDupeTicks 0`, `finalNoticeCount 457`, `terminalStateHash '9abcbfa9…'`); `bun run farmbench run --seed 1` (`steps 1460`, `finalHash '284b2217…'`, `navCents 22507861`); `pivot.ts` P1 (herd pivot throws at `end_phase`); `src/farmbench/engine/facade.ts#stateHash:328`, `#endPhase:268`; `src/farmbench/cli/commands/verify-run.ts:28`; `lat.md/provenance-integrity.md#Canonical hashing`; `lat.md/cli-and-operations.md#Verification depth`.
