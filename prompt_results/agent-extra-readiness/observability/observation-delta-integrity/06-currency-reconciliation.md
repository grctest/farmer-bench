# 06 — Currency reconciliation

**Question:** does `financeDelta` equal the before/after `buildObservation`
finance fields exactly?

**Result: PASS.**

## Source trace

- `src/farmbench/engine/observe.ts#observationDelta` computes `financeDelta`
  (lines 6610-6634) from `previous.finance` and `current.finance`:
  - `cashCents`, `debtCents`, `operatingLineCents` — emitted when they differ;
  - `navCents` — only emitted when both sides are numbers and they differ
    (`typeof previous.finance.navCents === 'number' && typeof current.finance.navCents === 'number'`).
- `buildObservation` exposes `finance` from persisted state
  (`observe.ts:6055-6062`), with `navCents` from `terminalNavCents(...)`
  (`src/farmbench/engine/state/nav.ts:82`), which always returns a number in
  the live path.
- `lat.md/finance.md#Night settlement` (and `finance.md#Idempotent settlement
  and observation parity`) state that settlement is the sole authority for
  these postings; the observation reads those same persisted values. So the
  delta arithmetic is the exact difference of the two projected views:
  `current.finance[key] - previous.finance[key]`.

## Probe — `probes/probe-06-currency-reconciliation.seed1.ts`

Evidence class: `runtime-probed-seed1`. Seed 1, day 1, morning.

| Field | Before | After | Expected Δ | Published `financeDelta` | Match |
|---|---|---|---|---|---|
| `cashCents` | 10000000 | 9999676 | -324 | -324 | yes |
| `debtCents` | 0 | 0 | 0 | omitted | yes |
| `operatingLineCents` | 5000000 | 5000000 | 0 | omitted | yes |
| `navCents` | 22143014 | 22143014 | 0 | omitted | yes |

- `dispatcherMatchesEngine: before: true, after: true` — the dispatcher's
  `get_observation` finance object equals `buildObservation(state).finance`
  on both sides.
- `allMatch: true`.

## What works

- `financeDelta` is the exact difference of before/after `buildObservation`
  finance fields; unchanged fields are omitted rather than zero-filled.
- The cash delta is backed by a ledger posting (see
  `08-evidence-and-settlement.md`).

## What is broken or missing for an agent

- **F-04 (Low, latent):** because `financeDelta.navCents` only emits when
  **both** sides are `typeof === 'number'`, an absent `navCents` on either side
  is indistinguishable from an unchanged NAV. In the current live path
  `terminalNavCents` always returns a number, so this cannot fire today; it is
  a type-level hazard because `Observation.finance.navCents` is optional
  (`observe.ts:4051`) and `ObservationOptions.navCents` is optional.
- Note `financeDelta` does not include `emergencyLoan` or any other finance
  subfield added to the view; the delta contract only covers the four published
  keys. If a new finance field is added to the view, `observationDelta` will not
  report it unless the template is extended.
