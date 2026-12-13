# Stage 9 — Field-worker duties and interactions with crops, herds, machines and stakeholders

Crop work orders change crop/soil state on completion, scouting writes crop observations, irrigation completes into soil water, and `soil_test` is a direct action whose result matures 1–3 business days later and persists on the field even if the sampling worker leaves.

## Evidence matrix

| Duty | Exact source symbol | Evidence |
|---|---|---|
| Crop work orders | completion dispatch in `crop-completion.ts` (e.g. plant/spray/fertilize/lime branches `1700-1730`) |
| Irrigation to soil water | `applyIrrigateCompletion` (`crop-completion.ts:1712-1715`); order created by `irrigate_field` (`field-work.ts:469-490`) |
| Scouting | `scout_field_visit` (`info-economy.ts:601-753`) appends field scouting history |
| `soil_test` direct action | `field-work.ts:1032-1390`: `createSoilTestRecord`, real 1–3 business-day `availableAt` (`soil-test.ts:391-402`), record appended to `field.soilTests` (`field-work.ts:1312`), fee posted |
| Result latency gate | `soilTestResultAvailable` (`soil-test.ts:440-448`); immediate nitrate credit only if already matured (`field-work.ts:1266-1275`) |
| Later settlement | `settleSoilTestNitrateCredits` (`soil-test.ts:527`), called by `settleStripTrialsNight` (`strip-trials.ts:332`) from the finance Night pass (`finance-system.ts:201`) |
| Worker binding | optional `workerId` charges hours/fatigue under the daily cap (`field-work.ts:1155-1250`) |
| Pending result survives quit | the test lives on `field.soilTests`, not on the worker (`field-work.ts:1312`) |

## Trace

- Public action: `soil_test`, `irrigate_field`, `scout_field_visit`, crop work orders.
- Handler: `field-work.ts`, `info-economy.ts`.
- Engine mutation: `field.soilTests`, soil water/nutrients, crop stand.
- Scheduler/Night: work-order completion; finance Night settles matured credits.
- Persisted state/invariants: `SoilTestRecord.availableAt` validated (`soil-test.ts:659-666`).
- Observation/alert: `availableAt`, `resultAvailable`, `turnaroundBusinessDays`, `ignoredArgs`.
- Ledger/NAV: $15/composite fee (`field-work.ts:1288-1305`).
- Evidence: source-verified.

## Findings

- **FW-06 (Low):** `SOIL_TEST_WORKER_HOURS_PER_COMPOSITE` lives in the tool registry (`field-work.ts:134`) and total sampling hours are clamped to 4, so a large-field test charges at most 4 worker hours regardless of composite count.

## Verdict

**Fully functional.**
