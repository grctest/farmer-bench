# Stage 6 — Dating

## Contract

Information artifacts should carry their own date arithmetic so staleness is explicit (`lat.md/information-programs.md#Information dating`).

## Implementation and live-caller chain

`info-state.ts:257-289` exports `infoDate`, `addInfoDays`, `compareInfoDates`, `infoNotExpired`, used by `info-sensors.ts`, `info-subscriptions.ts`, `imagery.ts`, `letters.ts`. `soil-test.ts` defines a local `SoilTestDate` (`:124-128`) and private `toAbsoluteRunDay` (`:1110-1113`) and imports none of them. `get_soil_report` reports `ageDays` (`:932`) with `validityWindowDays.status = 'provisional guidance; age is reported without expiry enforcement'` (`:967-971`).

## Evidence

- **source-verified:** import lists and the literals above.
- **committed-artifact:** `lat.md/information-programs.md#Information dating`.

## Verdict

**Partial — [S4](findings-and-fixes.md):** staleness is observable but not enforced; a stale credit still feeds the advisory band.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
