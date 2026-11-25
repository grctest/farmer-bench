# Intercrop and grazing farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` and `get_intercrop_status` are single registered entries reaching `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop` and persisted field state. One active companion per field, engine-priced seed, closed companion ids, 21-day rest with residual floor, feed-reserve/manure credit, minimum termination age and one-time N credit are real mutations; `intercropFactor` reaches `createAgronomySystem` for the first 60 days. Gaps: alerts never name the enabling tool, rest regrowth is driven by hardcoded zero rain/nitrogen, `manureHandlingEconomics` has no live caller, and companion rye termination bypasses the published immobilization penalty used by the standard cover path. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Companion seed, grazing labor, feed value, manure/nutrient return, competition, termination timing, yield and NAV were traced but not measured.

## Scope

The companion-crop integrator persona: planting one clover/vetch/cereal-rye companion per field, grazing within rest/residual rules, terminating for N credit and residue, herd-account effects, cash-crop interplay and profit over a 365-day horizon. Tillage policy, herd breeding/health programmes and marketing are out of scope. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; non-test design and implementation-map docs plus README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, herd Night pass, observation, settlement, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 0; Medium 2; Low 2. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Planting | [stage-2-planting.md](stage-2-planting.md) | Partially functional |
| 3 | Grazing | [stage-3-grazing.md](stage-3-grazing.md) | Partially functional |
| 4 | Termination | [stage-4-termination.md](stage-4-termination.md) | Partially functional |
| 5 | Herd accounts | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Partially functional |
| 6 | Cash-crop interplay | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **M-60-1 (Medium):** `intercropAlerts` emits a low-severity "still standing" message with no `requires`/enabling tool, so the agent is not pointed to `graze_cover_crop`/`terminate_intercrop`.
- **M-60-2 (Medium):** `coverPaddockFor` calls `restPaddockGrowth` with `rainMm: 0` and `nitrogenKgHa: 0`, so companion regrowth during the 21-day rest ignores live weather and soil N.
- **L-60-3 (Low):** `manureHandlingEconomics` has no production caller.
- **L-60-4 (Low):** companion cereal-rye termination banks the profile N credit directly and never applies `cerealRyeImmobilizationPenaltyLbAc`.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
