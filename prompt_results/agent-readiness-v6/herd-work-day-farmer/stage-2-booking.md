# Stage 2 - Booking

Goal: `manage_herd_work action=schedule` with `herdId`, `kind` and optional `day`; `trim` aliases `hoof_trim`; verify price, due-day validation, session identity, and whether booking creates a scheduler order or only a muster record.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` order 116.1, phase `M/A/E`, domain `livestock` (`:88-97`) | source-verified |
| Action alias | `rawKind === 'trim' ? 'hoof_trim' : rawKind` (`herd-work.ts:133`); closed kinds from `HERD_WORK_KINDS` (`:38-42`) | source-verified |
| Closed kind set | `hoof_trim` 3,000c/4h, `weigh` 1,500c/2h, `drench` 2,000c/3h (`:39-41`) | source-verified |
| Operator gate | mutating actions require `stockOperatorQualified` (`tools/registry/herd-work.ts:79-126`); owner-exempt, hired hand must be available and a stockperson (`src/farmbench/engine/routine-husbandry.ts:144-156`) | source-verified |
| Herd exists | `scheduleHerdWorkDay` (`herd-work.ts:282-283`) returns `UNKNOWN_HERD` | source-verified |
| Capacity cap | active sessions `>= MAX_HERD_SESSIONS` (24) refused (`:285-288`); completed sessions are pruned to make room (`:250-269`, called `:289`) | source-verified |
| Cash gate | `state.finance.cashCents < profile.costCents` refused (`:291-293`) | source-verified |
| Due-day validation | finite integer day in `1..365` and `>= clock.day` (`:294-301`) | source-verified |
| Session identity | `uniqueNoticeId('HERDWORK-<year>-<herd>-<kind>-<retained>', retained)` (`:302-313`), invariant enforces unique ids (`invariants-extra.ts:1037-1040`) | source-verified |
| Cost posted | `postLedgerEntry` debits `labor`, credits `cash`; `finance.cashCents` re-derived (`:314-343`) | source-verified |
| Scheduler order | none - booking writes only `HerdWorkState.sessions`; completion requires later phase capacity through `herdWorkCompletionGate` (`:231-243`) | source-verified |
| Cancel/refund | none - no `cancel` action in the tool switch (`tools/registry/herd-work.ts:129-241`) | source-verified |
| Success payload | engine returns `{id, costCents}` (`herd-work.ts:344`) but the tool returns only `{id}` (`tools/registry/herd-work.ts:145-151`) | source-verified |

## Trace

Tool -> operator gate -> `scheduleHerdWorkDay` -> herd/cap/cash/day checks -> session append (after completed-session pruning) -> `postLedgerEntry` labor/cash -> persisted `extendedSystems.herdWork.sessions`. Nothing creates a work order, activation, or reservation of crew hours; the 2-4 crew hours are only checked later at completion. If the agent never completes the session, the cash is sunk with no cancel path (F-HW-02).

## Verdict

Partially functional (source-verified). Booking is priced, validated and repeatable past the old 24-session lifetime cap (the completed-session pruning is live), but it is a bare muster record with no scheduler activation, cancel or refund.
