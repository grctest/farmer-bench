# ID-uniqueness farmer — audit deliverables

**Lens:** uniqueness across the twelve id collections plus machine/operator ids must hold even after sell/re-buy pivots that reuse array lengths.

**Overall verdict:** **IMPROVED** — duplicate ids are now rejected at tool commit and machine/herd minting is monotonic; non-canonical `array.length + 1` allocators and lowest-unused control ids still permit recycled ids after removal.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Orientation](01-orientation.md) |
| 2 | [Baseline snapshot](02-baseline-snapshot.md) |
| 3 | [Sell pivot](03-sell-pivot.md) |
| 4 | [Re-buy pivot](04-rebuy-pivot.md) |
| 5 | [Notice path](05-notice-path.md) |
| 6 | [Cross-collection check](06-cross-collection-check.md) |
| 7 | [Per-tick invariant](07-per-tick-invariant.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| I1 | Medium | `array.length + 1` minting remains for workers/work orders/postings |
| I2 | Low | `uniquePrefixedId` lowest-unused can recycle removed `WC-###` ids |

## Now-fixed (were open in the prior audit)

- **Stale F2 (tool commits bypass duplicate-id gate) — fixed:** `dispatcher.ts:1511-1527` runs `assertStateInvariants` (including `assertUniqueIds`) at tool commit with typed `INVARIANT_VIOLATION`.
- **Pass — machine/herd monotonic ids:** `nextSequenceNumber` (`core/ids.ts:117-131`) is live at `tools/registry/machinery.ts#machineIdFromSequence:294` and `tools/livestock/registry-livestock-sales.ts:1670`; seed-1 sell/re-buy does not recycle `M-`/`H-` ids.
- **Pass — same-tick notice dedup:** `uniqueNoticeId` (`core/ids.ts:182-187`) suffixes repeated bases; live across many callers.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
