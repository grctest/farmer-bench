# Stage 3 — Diagnostics (v4)

## Intended behavior

`prompts/48` §3.3 requires paid diagnostics with seeded noisy results, veterinary-account charges and result records, without ending the run on a repeat.

## Current state

**Works — PHH-1 FIXED.** `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts:131-226`) charges a `veterinary`/`cash` ledger pair, re-derives cash from the ledger, writes a bounded noisy `result`, and deduplicates notices via `uniqueNoticeId` (`:204-207`; probe two same-day `scc` calls produced unique ids and a clean `advance_one_day`).

**Broken/missing.** PHH-4 still-open: `operatorSkill` defaults to 1 (`src/farmbench/tools/registry/herd-health.ts:67`), so published floors ≤0.6 never bind unless volunteered. PHH-2 residual: `preg_check`, `lameness_score` and `scc` results are recorded but read only by the status tool; only FEC now reaches drench (stage 4/6).

## Fix

Derive skill from state and report overrides in `ignoredArgs`; wire remaining results into their domains.

## Verdict

Diagnostics settle money and no longer crash; their primary weakness is that the results are inert.
