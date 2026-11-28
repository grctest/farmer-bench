# Movement cap

**Verdict: guarded.** Movement records are bounded and certificates are state-gated; `HERD_MOVEMENT_CAP` is a retention cap, not a head-count cap.

## Intent

`lat.md/livestock-systems.md#Movement, processing, and reportables` publishes the 256-record cap, paged reads, state-derived ids and ignored caller clear flags; prompt §3.5 requires the cap to bound repeated certificates.

## Reality (source-verified)

- `src/farmbench/engine/livestock-movements.ts:25` — `HERD_MOVEMENT_CAP = 256`; `appendHerdMovement` keeps the last 256 rows plus the earliest purchase row so the arrival standstill stays provable.
- `issueMovementCertificate` applies standstill/avian-ban evasion rules; `:291-306` requires a positive integer `head <= herd.head` and blocks treatment withdrawal.
- `movementPage` bounds a page regardless of requested limit.
- `lat.md/livestock-systems.md` publishes `IGNORED_MOVEMENT_CLEAR_FLAGS` (`certificateOnFile`, `withdrawalCleared`, `quarantineCleared`) as reported-but-ignored caller flags.
- The certificate tool routes through `issueMovementCertificate` and surfaces `STANDSTILL_BLOCK`/`WITHDRAWAL_BLOCKED`; actual sale paths decrement `herd.head`.

## Observed

Source-verified this pass. Repeated certificates append bounded records; they do not mint head — actual sale paths remove head from the herd. No movement-session probe was run.

## Classification

**Guarded.** Prompt §3.5's wording is imprecise: the cap bounds stored records, while per-certificate head is bounded by `herd.head` and standstill/withdrawal gates.
