# Stage 3 — Availability gate

Question: does `soilTestResultAvailable` withhold the result until that day, and does it gate every credit consumer?

## Documented contract

`lat.md/precision-agronomy.md#Soil testing` says `soilTestResultAvailable` gates results and nitrate credit; `lat.md/information-programs.md#Information dating` repeats that soil-test timing is a separate seam using the same 365-day basis.

## Live gate

`src/farmbench/engine/soil-test.ts#soilTestResultAvailable` (lines 441–449):

```ts
toAbsoluteRunDay({ yearIndex: clock.yearIndex, day: clock.day }) >=
toAbsoluteRunDay(record.availableAt)
```

`toAbsoluteRunDay` (lines 1198–1201) is `yearIndex * 365 + day`, consistent with `info-state.ts#compareInfoDates` (which also uses `year*365+day`). The comparison is inclusive, so the result appears exactly on `availableAt` and not before.

## Every live consumer traced

| Consumer | File/symbol and line | Gate |
|---|---|---|
| Night credit settlement | `soil-test.ts#settleSoilTestNitrateCredits` line 542 | `!soilTestResultAvailable(test, state.clock)` → skip |
| Submission-time credit read | `field-work.ts#soil_test` line 1267 | gates `nitrateCredit` (but see finding F7: branch is unreachable) |
| MRTN credit | `observe.ts#get_corn_mrtn_n_rate_band` lines 759–767 | `.filter(test => soilTestResultAvailable(...))` |
| Soil report credit + composites + IDW | `observe.ts#get_soil_report` lines 947–958, 959–977, 1031–1064 | `resultAvailable ? ... : null/undefined` |
| Lime stale status | `observe.ts#get_soil_report` line 1095 | `.filter(soilTestResultAvailable)` |
| Fertilizer work-order recommendation | `registry-work-orders.ts#createFertilizerWorkOrder` line 1609 | `.filter(soilTestResultAvailable)` |
| Pending-grid prescription suppression | `registry-work-orders.ts` line 1437; `observability.ts` lines 547/1273; `observability-variable-rate.ts` line 176; `registry-work-order-lime.ts` line 365; `w3-read-tools.ts` line 300 | gated on `!soilTestResultAvailable` or a completed-test filter |
| Program soil-test evidence | `soil-test.ts#filedSoilTestForYear` line 460 → `ecosystem-markets.ts#ecosystemSoilTestEvidence` line 374 | `.find(soilTestResultAvailable)` |

Invariant backstop: `assertSoilTestRecord` (soil-test.ts lines 661–668) rejects a `nitrateCreditSettlement` whose `settledAt` absolute day is earlier than `availableAt`; it is invoked by `src/farmbench/engine/state/invariants.ts` line 693, which runs from tick, dispatcher and persistence paths.

`get_soil_status` (`observability.ts#getSoilStatus`, lines 2292–2309) is a thin alias that resolves `observeToolEntries` entry `get_soil_report` at lines 191–193 and delegates to it, so it inherits the identical gate and payload.

## What works (source-verified)

- No live consumer applies or displays a nitrate credit before `availableAt`. The suspected early-credit seam is **not confirmed**.
- The gate is enforced twice: at each consumer and in the persistent invariant.

## What is broken or missing

- **F5 (LOW) — the helper does not self-gate.** `soilTestNitrateCredit` (soil-test.ts lines 485–526) takes a record and clock but never calls `soilTestResultAvailable`; it trusts every caller. All five current callers gate (listed above), so this is a defensive/dead-seam risk, not an observed early credit.
- **F7 (LOW) — dead submission branch.** In `field-work.ts#soil_test`, `resultsAvailable` (line 1267) is computed against a record that was just created with `availableAt ≥ sampledAt + 1 business day`, so it is always `false`; the `soilTestNitrateCredit(...)` call at lines 1271–1275 and the `applyNutrientFlux` at lines 1305–1312 are unreachable on submission. The gate works, but the code implies a credit path that can never run.
- **F9 (LOW) — field-level status mismatch.** `get_soil_report` sets field `status` from `tests[tests.length - 1]?.status` (observe.ts lines 1084–1087) while `hasCompletedTest` uses `tests.some(status === 'complete')` (lines 1076–1078). A newer pending test therefore reports the field as `pending` even though an earlier test is complete; per-test statuses remain correct.

No runtime probe was run; conclusions are source-verified.
