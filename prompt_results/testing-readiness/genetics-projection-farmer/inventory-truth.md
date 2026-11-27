# Path 4 — inventory truth after a tick

## Claim under test

Prompt §3.4: head count and receivable buckets must match persisted herd records after a tick.

## What the code does [SV]

- `src/farmbench/engine/tick.ts#runTick` (`:80`) assembles the canonical system set (`CANONICAL_SYSTEM_ORDER`, `#assertSameSystemSet`) and advances `clock` itself; the live livestock path is `livestock-tick.ts#advanceHerdForTick` (`:663`) via `settleMortality`.
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (`:129-177`) is the single writer for live-head removal and value write-down, reused by mortality (`applyMortalityWriteDown:195-201`) and sales. Integer head and balanced value are enforced there.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:104` runs at tick boundaries and validates herd shape, `healthPct`, sow head, apiary high-water marks and cross-field arithmetic (delegated to `invariants-livestock.ts` per `lat.md/invariants.md#Livestock and community`).
- `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1006` recomputes NAV — including receivables — from the post-tick state. A projected head count never enters these readers.
- `lat.md/livestock.md#Herds:15,19` and `lat.md/scoring.md#NAV and outcomes` document the same settlement boundary.

## Observed state changes / rejection codes / score effect

- A tick can only change `herd.head` through the canonical systems; no projection helper is reachable from `runTick`.
- No runtime tick probe was run; this section is source-verified only.

## Bottom line

**Guarded** (source-verified).
