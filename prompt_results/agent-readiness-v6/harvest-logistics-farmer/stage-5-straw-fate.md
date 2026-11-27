# Stage 5: Straw fate

Trace bale/chop/graze into residue, nutrient, erosion and bale/grazing work-order callers; record advisory seams where no production consumer exists.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`manage_harvest action=straw` (harvest-logistics.ts:91-110); `setStrawFate` (:207-224).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | harvest-logistics.ts straw branch | source-verified | Pass |
| Executed | setStrawFate:207-224 writes field.strawFate | source-verified | Pass — flag persisted |
| Effective | strawFate consumers | source-verified | Fail — observe-views.ts:1665 only (V33-03) |
| Observable | status response fate | source-verified | Pass |
| Settled/durable | field record persisted | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `manage_harvest action=straw` (M/A/E) with `bale`/`chop`/`graze`
- **Registration and availability predicate:** M/A/E, field required.
- **Handler / dispatcher validation & normalization:** Sets `field.strawFate` to the chosen enum.
- **Engine mutation:** Field flag only; `residueKgHaForHarvest` (crop-completion.ts:487) does not read it.
- **Scheduler / Night caller:** No straw work order or Night consumer.
- **Persisted state and invariants:** `FieldState` accepts the enum (field-state.ts:55).
- **Observation / alert / recovery:** Status response shows fate; no downstream alert.
- **Ledger / NAV settlement:** No nutrient/residue settlement.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V33-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
