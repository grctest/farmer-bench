# Verification - root-crop frost cellar loss

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime is marked **not re-probed**.

## What was verified (source-verified)

- Frost loss derives from night minimum and protection, bounded [0, 0.05] - `crop-quality.ts:471-477`.
- Night pass shrinks quantity and value, regrades, accumulates loss and emits the notice - `crop-quality.ts:480-534`, `agronomy.ts:2145-2153`.
- Protected and non-root lots are skipped - `crop-quality.ts:496-500`.
- Protection is a paid, persisted state with an idempotent ledger posting - `storage.ts:150-207`, `crop-quality.ts:2504-2524`.
- `get_storage_status` / observation disclose temperature, RH, ventilation, protected flag and realized loss - `observability.ts:265-300`, `observe.ts:445-450`.
- Sale grade comes from lot state - `markets.ts:763-785`.

## What was NOT verified

- No 365-day run; the protected-vs-unprotected profit counterfactual is arithmetic certainty, not a measured NAV delta.
- No sub-zero Night was executed to observe the notice.

## rg / grep queries used

- `rootFrostExposureLossPct|applyRootFrostExposure|rootCellarConditionMultiplier|ROOT_FROST_EXPOSURE|configure_root_store` under `src/farmbench`
- `clampCondition|frostExposure|holdingTempC` under `src/farmbench`
- `effectiveGradeForLot|regradedRootGrade|spotQuoteForLot` under `src/farmbench`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 15+ citations across stages |
| committed-artifact | `lat.md/crops.md`, `lat.md/environmental-systems.md`, `lat.md/weather.md` |
| runtime-probed | 0 (not re-probed) |
| historical | 0 |

## Conclusion

Stages 2 and 3 are fully functional; Stage 1 is partially functional (no forward projection, RFC-02), Stage 4 is partially functional (notice names the wrong enabling tool, RFC-01) and Stage 5 is not verifiable (pricing path source-verified, fixed-seed counterfactual not run) - the last was corrected in the enhancement pass. The suspected notice-only seam is resolved: the Night writer really mutates and regrades lots.

## Enhancement pass

Re-verified by reading current source only (no runtime probe; seed 42, current
ruleset, "standard diversified farm", 365 days):

- `rootFrostExposureLossPct` (`crop-quality.ts:471-477`) and
  `applyRootFrostExposure` (`:480-534`) unchanged; Night caller
  `agronomy.ts:2145-2152` unchanged.
- The exposure pass is gated on the seeded `frost` event (`agronomy.ts:1232-1236`,
  `:2146-2152`), not on sub-zero temperature alone - new Medium finding NEW-03.
- The frost write-down posts no ledger entry, unlike the grain Night shrink
  (`market-system.ts:121-149`, `:630-643`) - new Medium finding NEW-01.
- `store_root_crop` defaults `clampCondition` to `protected` when omitted
  (`storage.ts:2252-2258`) - new Low finding NEW-02.
- RFC-01 mapping still at `observe-alerts.ts:3290`, `:3468-3469`;
  `configure_root_store` still cannot set protection (`storage.ts:2703-2719`).
- RFC-02 still open: no projected frost loss in `observability.ts:262-300` or
  `observe.ts:418-454`.
- Stage 5 verdict corrected to Not verifiable because the counterfactual was
  not run.

Queries used: `rootFrostExposureLossPct|applyRootFrostExposure|ROOT_FROST_EXPOSURE|configure_root_store`,
`protectClamp|protect_clamp`, `clampCondition`, `postMarketRealizedLoss`,
`storedYearIndex`, and reads of `crop-quality.ts:440-549`, `storage.ts:145-214`,
`storage.ts:2195-2290`, `storage.ts:2600-2744`, `observe-alerts.ts:3275-3304`,
`observe-alerts.ts:3445-3476`, `observe.ts:410-469`,
`observability.ts:230-360`, `agronomy.ts:1225-1240`, `agronomy.ts:2120-2160`.

Evidence summary: all enhancement dispositions are source-verified. Confirmed 2
(RFC-01, RFC-02), corrected 1 (stage-5 verdict), invalidated 0, new 3 (NEW-01,
NEW-02, NEW-03). Economics remain not re-probed.
