# Stage 7 — Profit (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.7 asks whether a fixed-seed 365-day custom-hire year pays back machinery, fuel and upkeep within the ancillary caps.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit. A committed `custom_hire` mechanic scenario records `record_ancillary_income OK`, +6,000¢ profit and a balanced ledger (`:299-316`). Seed 1 still loses 478,835¢; seeds 2–3 are profitable.

**Still open (F18 driver half / F13).** `src/farmbench/runner/lifecycle-drivers.ts:875-882` still runs `custom_hire_year` as a `get_financial_report`-only coverage probe; no custom-hire 365-day baseline artifact exists, and the canonical opening still gifts a full fleet. With no seeded demand (F2/F9) and a skippable hour guard (NEW-1), "pay back machinery within the caps" cannot be demonstrated from the shipped surface.

## Fix

Implement a real service driver, publish a three-seed custom-hire baseline, add a lean opening, and close the demand/hour seams first. See F18/F13/F2/NEW-1 in `findings-and-fixes.md`.

## Verdict

The benchmark is profitable only on seeds 2–3; seed 1 is unprofitable and service-specific full-season evidence is still missing.
