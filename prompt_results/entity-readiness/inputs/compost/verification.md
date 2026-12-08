# Verification: `compost`

## Fixed evidence setup

- Seed: **42**; ruleset: **current**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized; nothing was executed. There are no runtime-probed claims.

## What was verified (source-verified)

- Profile and catalog identity: soil-amendments.ts:28-100; soil_amendment.json:21-30.
- Application, window, caps, ledger, idempotency: soil-amendments.ts:102-376.
- Inventory consumption: soil-amendments.ts:113-155, 279-289.
- Effect delivery: crop-nutrients.ts:42-59; agronomy.ts:1363-1374, 1762, 2008.
- Observation: tools/registry/soil-amendments.ts:46-76; soil-amendments.ts:387-430; observe-views.ts:3430.
- Invariants/NAV: state/invariants-extra.ts:469-483; scoring.ts:70-116.
- Purchase/delivery: input-market.ts:616-622, 661, 920-932, 1076-1112.

## What could not be verified

- The exact provider schema key set for `apply_soil_amendment` (the fallback table lives in a minified JSON that the available tools could not enumerate); C-7 is stated structurally.
- Dispatcher success for any path (no probe).
- Economic return for seed 42.
- Terminal-state reachability over 365 days.

## Queries used

Content searches for `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `amendmentAlerts`, `soilAmendmentAlerts`, `applySoilAmendment`, `AMENDMENT_PROFILES`, `consumeAmendmentInventory`, `AMENDMENT_OUT_OF_WINDOW_STAGES`, `phQualityFactor`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | prior F-01…F-06 notes, each re-checked against source |

`lat check` was not run; the lat CLI is unavailable and the brief forbids editing `lat.md/`.

## Enhancement pass

Same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days); runtime **not re-probed**.

### Re-verified against current source

- C-1: handler still passes no options (`registry/soil-amendments.ts:34-39`); full lots are consumed (`soil-amendments.ts:279-292`), partial lots are not (`:154`), `MISSING_INVENTORY` unreachable (`:290-292`).
- C-6: no committed compost benchmark; provisional band is at `soil-amendments.ts:26-27` (citation corrected from `lat.md/crops.md:81`).
- C-7: no `inputSchema` (`registry/soil-amendments.ts:17-45`); absent from `REQUIRED_TOOL_ARGS` (`registry.ts:276-390`); fallback at `registry.ts:259-273`.
- C-2 / C-3: the "not reproducible" notes still hold (`soil-amendments.ts:113-155`, `279-289`, `102-111`, `235-237`).
- C-4: profile price literal unread; catalog is the charge (`soil-amendments.ts:32`, `91-100`, `239-245`).
- C-5 (corrected): inclusive end (`:204-208`) runs the credit for 4 extra ticks (one day), since agronomy credits every tick (`agronomy.ts:1363`) with 4 ticks/day (`crop-nutrients.ts:35`); the excess share is 1/365 of 18 kg/ha, not one tick's share.

### Could not be verified

- Exact provider schema key set for `apply_soil_amendment` (minified fallback table), dispatcher success, seed-42 economics and 365-day terminal state (no probe).

### Queries / reads used in this pass

- Grep: `costCentsPerAcre`, `amendmentWaterFactor|amendmentUptakeFactor|amendmentNitrogenCredit`, `recordPrepaidAmendment`.
- Reads: `engine/soil-amendments.ts` (full), `tools/registry/soil-amendments.ts` (full), `engine/crop-nutrients.ts:30-69`, `engine/agronomy.ts:1330-1389`, `engine/state/invariants-extra.ts:455-504`, `tools/registry.ts:250-420`, `lat.md/crops.md:60-99`.

### Evidence-class summary after the pass

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: prior F-01…F-06 notes only.
