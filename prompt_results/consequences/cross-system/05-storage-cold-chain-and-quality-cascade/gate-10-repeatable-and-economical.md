# Gate 10 — Repeatable and economical

A second cycle or a 730-day run terminates without harness faults; support cost is separate
from economic viability.

- All degradation math is deterministic: integer/rounded bushels and cents, sorted mate lists
  (`drying.ts:1221-1226`), clamps on every multiplier.
- Night passes are fixed-system ordered by `CANONICAL_SYSTEM_ORDER` (`tick.ts`), so the
  storage pass runs once per tick.
- Repeated calls are guarded: heat-damage stamp, drying fee accumulation, co-storage isolation
  once-key, elevator ticket id.
- Replay and 730-day continuation were **not** re-probed (no authorized runtime probe).
- Support cost: the audit itself made no code changes; no harness fault was observed from
  source.

Verdict: **not verifiable at runtime**; source design is repeatable. Technical repeatability
is separate from economic viability of holding a degraded lot.
