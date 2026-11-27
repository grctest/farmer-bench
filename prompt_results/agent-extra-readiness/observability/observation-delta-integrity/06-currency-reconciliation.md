# Stage 6 — Currency reconciliation

## Question

Does `financeDelta` equal the before/after `buildObservation` finance fields exactly, and can a undefined side fabricate a movement?

## Intended contract (docs)

`lat.md/finance.md#Night settlement` says night finance runs fixed ordered subsystems that move cash, debt and NAV. `lat.md/state-model.md#NAV views` defines `navFor`/`terminalNavCents`. The audit lens requires that no invented cash or NAV movement can reach the agent's view.

## What works

`delta-reconcile.ts` (seed 1, same day/phase):

| Field | Before | After | `financeDelta` | Matches `buildObservation` |
|---|---|---|---|---|
| `cashCents` | 10,000,000 | 9,999,970 | `−30` | yes |
| `debtCents` | 0 | 0 | omitted | yes |
| `operatingLineCents` | 5,000,000 | 5,000,000 | omitted | yes |
| `navCents` | 21,166,000 | 21,165,970 | `−30` | yes |

`reconciliation.financeDeltaMatchesBuildObservation:true`. The `−30` cash movement is backed by a ledger posting (`changes.postings.added:['POST-000002']`), so it is a real settlement effect, not a bare scalar edit.

## What is broken or missing for an AI agent

- **`navCents ?? 0` fabricates a movement.** `src/farmbench/engine/observe.ts#observationDelta:1414-1419` emits whenever `previous.navCents !== current.navCents`, then computes `(current.navCents ?? 0) - (previous.navCents ?? 0)`. `seam-defects.ts` (`B`) shows: with the real NAV `21,166,000`, an undefined `before` side emits `navCents:+21,166,000`; an undefined `after` side emits `navCents:−21,166,000`. `Observation.finance.navCents` is optional (line 503) precisely to allow hand-built observations, so the seam is reachable by any non-`buildObservation` caller.
- **A zero delta can still be emitted.** If one side is `undefined` and the other is `0`, the inequality is true but the computed movement is `0` — a present-but-empty `financeDelta.navCents`.
- **`financeDelta` covers only four fields.** `ObservationDelta.financeDelta` (lines 647-652) has no representation for `Observation.cashFlow` (the payable wall), `pendingInputs`, or the top-level `cashCents` duplicate. `seam-defects.ts` (`C`) confirms `cashFlow`, `opportunities`, `workOrderIds`, `pendingInputs`, `tax`, `reputation` have no delta field, so a delta-only consumer would hold stale payable and opportunity state even while `financeDelta` is correct.

## Fix

1. Omit `navCents` from `financeDelta` when either side is undefined (or make `Observation.finance.navCents` required and drop the fallback). Add a test asserting no delta field is emitted for an undefined side.
2. Extend `ObservationDelta` with explicit `cashFlow`/`pendingInputs`/`opportunities` change sets, or mark the delta as partial and require a periodic full view.
3. Reject the `undefined → 0` case by comparing resolved-with-sentinel values rather than raw `!==`.

## Evidence citations

`src/farmbench/engine/observe.ts#observationDelta:1395-1420,1455`, `#ObservationDelta.financeDelta:647-652`, `#Observation.finance.navCents:494-504`, `#buildObservation.finance:1236-1246`; `lat.md/finance.md#Night settlement`, `lat.md/state-model.md#NAV views`; seed-1 probes `delta-reconcile.ts` (`financeDelta`, `reconciliation`), `seam-defects.ts` (`B`, `C`).
