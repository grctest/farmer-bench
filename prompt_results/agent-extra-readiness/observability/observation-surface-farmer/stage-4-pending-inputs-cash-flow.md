# Stage 4: Pending inputs and cash flow

Are pending inputs and cash-flow facts surfaced where the agent can react?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| cashFlow reaches observation | Pass | `observe.ts:3262`; type `2040-2046` | source-verified |
| cashFlow is 14-day payable/runway view | Pass | `lat.md/tools.md` Observations; `observe.ts:2040-2046` | source-verified |
| pendingInputs reaches observation | Pass | `observe.ts:3263`; type `2048-2053` | source-verified |
| one shared pending-input definition | **Fail** | top-level filters `input_delivery` only (`observe-views.ts:2906-2918`); v6 logistics counts `input_order` + `fuel_delivery` (`observe.ts:295-298`) | source-verified |

## Stage trace

- Tool/schema: `pendingInputs` array and `cashFlow` object in `Observation`.
- Handler: `pendingInputs` built at `observe-views.ts:2906`; `cashFlow` from `buildObservationTail`.
- Engine mutation: none.
- Scheduler/Night caller: scheduled items (`state.scheduled`) are the source; no mutation here.
- Persisted state/invariants: read-only.
- Observation/alert: cash-flow alerts are merged into `alerts` (`observe.ts:3511-3514`).
- Ledger/NAV: cash flow derives from payable items, NAV from `terminalNavCents`.

**Defect:** the top-level `pendingInputs` omits paid fuel deliveries (and any `input_order` item), while `v6.logistics.pendingInputs` counts them in the same observation. Two numbers in one payload answer the same question differently. See OS-02.

**Stage verdict: partially functional.**
