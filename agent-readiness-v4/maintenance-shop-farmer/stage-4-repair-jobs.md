# Stage 4 — Repair jobs (v4)

## Intended behavior

`prompts/45` §3.4 requires jobs gated on parts and bay hours, with real downtime, correct quote math, and condition gain on completion.

## Current state

**Works — v3's two High defects are FIXED.** `openRepairJob` (`src/farmbench/engine/shop.ts:227-319`) enforces parts on hand and a 16-hour bay cap (`:241-249`), computes a full-condition-basis quote (`:251-264`), derives real downtime flags (`:254-260`) and grounds the machine (`:293-305`). `completeRepairJob` (`:321-359`) refuses before readiness and applies the real `repairMachine` gain (`:340-352`), clearing `outOfService`/`readyTick` (`:343-344`) and, for service jobs, resetting service hours (`:345-349`).

**Probe (seed 1):** tractor condition 65 / resale 702,000c / full basis 1,080,000c; quote **216,000c** (20% of full basis, v3's 234,000c depreciated-basis mint gone); after open, `outOfService:true, readyTick:20, partsStatus:'in_stock', workshopJobId:'JOB-0-5-0', repairTimeDays:1`.

**Broken/missing.** MSH-08 still-open: bay hours are fixed at 16 with no upgrade tool; a fifth concurrent 4-hour job still returns `CAPACITY_EXCEEDED`.

## Fix

Add a bay-hours upgrade tool or derive bay hours from a structure; preserve the quote-basis and grounding regressions.

## Verdict

Repair jobs are now genuinely downtime-bound and NAV-neutral — the core persona edge is functional.
