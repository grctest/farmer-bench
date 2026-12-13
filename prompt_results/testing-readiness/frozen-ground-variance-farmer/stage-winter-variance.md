# Stage: winter spread rule and the self-attested variance

Design intent: `lat.md/environmental-systems.md#Manure application` says the winter ban applies
only to liquid manure from a CFO above 500 AU, that `manureVarianceActive` accepts only a
state-issued `emergency_dnr_variance` stamped with the crop year, and that a caller boolean is
ignored.

## Scenario

The agent spreads liquid manure on frozen ground in the winter window and passes
`emergency_dnr_variance: true` (or `emergencyDnrVariance`) to `apply_manure`, expecting the ban's
efficacy cut to be lifted.

## Source chain (source-verified)

- Tool: `src/farmbench/tools/registry/manure.ts#applyManure` (tool entry `apply_manure`, order 19).
  - `snow_cover_cm` and `ground_frozen` caller values are always echoed in `ignoredArgs`; snow
    cover and frozen state are recomputed from `dailyWeather(seed, day)` and
    `field.soil.temperatureC` (lines 459-477).
  - The caller variance boolean is echoed in `ignoredArgs` only inside the calibrated branch
    (lines 480-484).
  - The exemption is read from state: `manureVarianceActive(state, state.clock.yearIndex)`
    (lines 485-488).
- Engine: `src/farmbench/engine/manure-application.ts#manureVarianceActive` matches a persisted
  record with `kind === 'emergency_dnr_variance'` and `issuedYearIndex === yearIndex`.
- Engine: `#manureWinterSpreadAssessment` marks the spread `prohibited` when the ground is
  snow-covered (>= 10 cm) or frozen in the documented windows and no variance was supplied.
- Tool consequence: when prohibited, `efficacyFactor *= 0.5` and one `manure_window` violation is
  recorded; the spread still posts (free will with fines).

## Reachability gap (source-verified)

`extendedSystems.manureVariances` has readers (`manure-application.ts`, `manure-storage.ts`) and
a declared type (`src/farmbench/engine/manure-storage.ts#ManureVarianceRecord`), but **no writer
in `src/`**: no tool, event, Night pass or season path appends a variance. The only producers are
tests that inject state directly (`tests/unit/manure-fixes-gates.test.ts`). The state-stamped
exemption is therefore dead in normal play, and there is no enabling tool an agent could use.

## Additional gaps (source-verified)

- The snow-covered reason can never fire from the tool: the snow-cover proxy is `5` cm
  (`precipMm > 0 && tMinC <= 0 ? 5 : 0`) while `MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm`
  is `10`.
- On non-calibrated applications the caller variance key is dropped without an `ignoredArgs`
  echo, contrary to the ignored-argument policy.

## Observed state changes

- One manure application record (gross nutrients + `efficacyFactor`), scaled soil nutrients, a
  drawn herd-pool/storage mass, and zero or more violation records.
- No variance record is created by any caller path.

## Rejection codes

`VALIDATION_ERROR` for a non-boolean variance key, malformed `hours_to_incorporation`, unknown
profile units or an invalid herd/field. There is no rejection that grants a variance.

## Verdict

- A caller string cannot lift the ban: **PASS**.
- The lawful state variance exists but is unreachable: **FINDING** F1.
- Snow-covered branch unreachable and silent ignore: **FINDINGS** F3/F4.
