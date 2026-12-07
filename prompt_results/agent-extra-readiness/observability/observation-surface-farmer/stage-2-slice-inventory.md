# Stage 2: Slice inventory

Enumerate every `Observation` field and compare it to actionable state fields that exist in `FarmState`.

## Evidence matrix

| Slice | Present in `Observation` | Source | Class |
| --- | --- | --- | --- |
| clock/date/cash | yes | `observe.ts:1927-1932` | source-verified |
| opportunities | yes | `observe.ts:1934` | source-verified |
| sales | conditional | `observe.ts:1936` | source-verified |
| parlourCrew | conditional | `observe.ts:1938` | source-verified |
| domains/capabilities | yes | `observe.ts:1952-1954` | source-verified |
| capacity | yes | `observe.ts:1964` | source-verified |
| noticeCount/notices | yes | `observe.ts:1984,2013` | source-verified |
| storage | conditional | `observe.ts:2019` | source-verified |
| cashFlow | conditional | `observe.ts:2040` | source-verified |
| pendingInputs | yes | `observe.ts:2048` | source-verified |
| finance | yes | `observe.ts:2054` | source-verified |
| fields/herds/apiary/ponds | yes/conditional | `observe.ts:2065-2072` | source-verified |
| readiness (crew, herdCare) | yes | `observe.ts:2426-2429` | source-verified |
| owner | yes | `observe.ts:2440` | source-verified |
| workOrders/alerts/deadlines | yes | `observe.ts:2483-2485` | source-verified |
| activity/yesterday | yes | `observe.ts:2486-2492` | source-verified |

## Stage trace

- Tool/schema: `Observation` is the schema (`observe.ts:1926`).
- Handler: `buildObservation` returns the object at `observe.ts:3206-3544`.
- Engine mutation: none.
- Observation/alert: every listed slice is assigned in the return literal, including `pendingInputs` (`3263`), `cashFlow` (`3262`), `domains` (`3240`) and `readiness` (`3468`).
- Persisted state/invariants: read-only projection.
- Ledger/NAV: `finance` block (`3264-3274`).

**Gap:** optional slices are simply omitted when inactive (`storage` is the exception: it returns `active:false`). The `capabilities` map explains domain absence, so omission is mostly interpretable. The substantive inventory defects are tracked in stages 3, 4 and 8.

**Stage verdict: partially functional.**
