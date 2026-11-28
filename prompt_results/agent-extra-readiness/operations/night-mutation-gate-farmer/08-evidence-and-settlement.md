# 8. Evidence that the gate is not cosmetic

**Verdict: PARTIAL (runtime-probed).**

## Contract / docs

`lat.md/simulation.md#Phase clock` — the Night gate is a live dispatcher guard; `lat.md/runner-internals.md#Failure classification` — rejection codes are agent-visible evidence.

## Evidence

| Night call (seed 1, `clock.phase='night'`) | Code |
|---|---|
| `get_observation {}` | `OK` |
| `pause_work_order {id:'WO-999', dry_run:true}` | `PHASE_NOT_ALLOWED` |
| `pause_work_order {id:'WO-999'}` | `PHASE_NOT_ALLOWED` |
| `end_phase {}` | `OK` |

- **source-verified** — all four outcomes follow `dispatcher.ts:1019` (`rejectionRead`) and `1068-1086` (gate). No state mutation reached a handler in the refused calls.
- **runtime-probed (committed-artifact)** — codes above captured with bun v1.4.5 in a forced-Night session.

## What works

Reads and phase advance survive Night; ordinary mutations are refused with a clear code; the gate is demonstrably live, not advisory.

## What is broken / missing

The dry-run preview of a mutation is refused too (stage 3), so the documented safe-planning path is missing. A full 365-day forced-Night season trace was not captured.

## Fix

Apply the NG-01 dry-run exemption and re-run the Night code table to confirm the dry-run row becomes `OK` with an unchanged state digest.
