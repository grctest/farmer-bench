# Agent-memory-archival-recall farmer — audit deliverables

**Lens:** an agent must recover overwritten memory entries from the bounded archive, and overflow/scratchpad clearing must be honest and observable.

**Overall verdict:** **PASS WITH RESIDUAL GAPS** — bounded archival recall, patch disjointness, overflow counting and pagination are live and probed; persistence read-model and hub validation remain incomplete.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Archival recall](01-archival-recall.md) |
| 2 | [Patch discipline](02-patch-discipline.md) |
| 3 | [Observable overflow](03-observable-overflow.md) |
| 4 | [Scratchpad lifecycle](04-scratchpad-lifecycle.md) |
| 5 | [Persistence](05-persistence.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| M1 | Medium | `memory_snapshot` is INSERT-only; restore reads `state_json` |
| M2 | Medium | No memory validator in the invariant hub |
| M3 | Low | Scratchpad archive stamps use clear day, not authoring day |

## Now-fixed (were open in the prior audit)

- **Pass (previously unverified) — bounded archive:** `MEMORY_ARCHIVE_ENTRY_LIMIT=1000` with `archiveOverflowCount`; runtime-probed 1005 overwrites → archive length 1000, overflow 4, filtered pagination 3 items.
- **Pass — patch discipline:** structured/legacy forms disjoint (`parseMemoryPatch:381-414`); runtime probe conflict → `ok:false`; identical rewrite archives nothing (`:554,600-603`).
- **Pass — scratchpad gating:** `clearScratchpad` archives only non-empty scratchpad and is invoked at the phase boundary (`runner/phase-advance.ts:39-52`).

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
