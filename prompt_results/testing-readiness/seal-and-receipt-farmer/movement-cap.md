# Movement cap

**Verdict: guarded.** Movement records are bounded and certificates are state-gated; `HERD_MOVEMENT_CAP` is a retention cap, not a head-count cap.

## Intent

`lat.md/livestock-systems.md#Movement, processing, and reportables` publishes a 256-record cap, a 50-row page, state-derived ids and ignored caller clear flags; prompt §3.5 requires the cap to bound repeated certificates.

## Reality (source-verified)

- `src/farmbench/engine/livestock-movements.ts:25` — `HERD_MOVEMENT_CAP = 256`; `:133-146` `appendHerdMovement` keeps the last 256 rows plus the earliest purchase row so the arrival standstill stays provable.
- `:224-260` — `issueMovementCertificate` applies standstill/avian-ban evasion rules; `:291-306` requires a positive integer `head <= herd.head` and blocks treatment withdrawal.
- `:349-366` — `movementPage` bounds a page to 200 rows regardless of requested limit.
- `lat.md/livestock-systems.md:63` publishes `IGNORED_MOVEMENT_CLEAR_FLAGS` (`certificateOnFile`, `withdrawalCleared`, `quarantineCleared`) as reported-but-ignored caller flags.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts:163-183` routes the certificate tool through `issueMovementCertificate` and surfaces `STANDSTILL_BLOCK`/`WITHDRAWAL_BLOCKED` with enabling tools; `tools/livestock/registry-livestock.ts:2369` decrements `herd.head` on actual sales.

## Observed

Source-verified only. Repeated certificates append bounded records; they do not mint head — actual sale paths remove head from the herd. No movement-session probe was run.

## Classification

**Guarded.** Prompt §3.5's wording is slightly imprecise: the cap bounds stored records, while per-certificate head is bounded by `herd.head` and standstill/withdrawal gates.
