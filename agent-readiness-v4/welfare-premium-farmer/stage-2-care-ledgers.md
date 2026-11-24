# Stage 2 — Care ledgers (v4)

**Works.** `CARE_TASK_SPECS`, `daysSinceFed`, `careStatus`, `herdIsNeglected` are live (`engine/care.ts:41-103,221-266`), and `recordCareTask` stamps bounded ledgers with a small health delta (`care.ts:273-335`). Standing duties call `recordCareTask` in the Night labour pass (`engine/workforce.ts:246,306`).

**Still broken (WP-02, partial).** `careStatus` now appends `feed_reserve_empty`/`water_reserve_empty` reasons (`care.ts:240-249`), but its own comment keeps penalties and `neglected` ledger-scoped (`:242-243`), and `recordCareTask` does not credit reserves. A current ledger can still coexist with a starving herd whose `healthScore` collapses. **WP-05:** `careDutyCoverage` (`care.ts:359`) still has no caller or tool.

**Fix.** Refill reserves from `husbandry_task feed/water`; surface duty coverage in `get_welfare_report`. Source-verified, runtime not re-probed.
