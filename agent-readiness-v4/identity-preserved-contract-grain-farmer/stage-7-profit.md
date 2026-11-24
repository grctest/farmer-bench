# Stage 7 — Profit (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.7 asks whether a fixed-seed 365-day contract year pays the premium above cleanout and compliance costs.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit. The `specialty_ip_malting_sale` mechanic scenario is committed with positive target value flow (`:145-174`). Only seed 1 remains unprofitable; the wall no longer blocks all seeds, but no persona-specific band exists.

**Still open (F-10 driver half).** `src/farmbench/runner/lifecycle-drivers.ts:866-873` still runs `malting_contract_year` as a read-only `get_field_status` coverage probe, and its floor is `minTerminalNavRatio: 0.3` (`:337`), so no closed, profitable *contract* year is demonstrated. Fixed-cost/yield calibration remains external work.

## Fix

Implement the real public-tool contract loop in the driver, raise the floor above 1.0, and publish a contract-specific baseline after calibration. See F-10 in `findings-and-fixes.md`.

## Verdict

The benchmark is profitable only on seeds 2–3; seed 1 is unprofitable and contract-specific profit evidence is still missing.
