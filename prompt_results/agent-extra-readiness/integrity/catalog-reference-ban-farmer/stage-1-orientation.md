# Stage 1 - Orientation

Do observation tools surface stored catalog ids distinctly from catalog definitions?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `engine/observe.ts#buildObservation` |
| Reachable | Yes | source-verified | observation tool entries in `tools/registry/observe.ts` |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Partial | source-verified | observation exposes state, not a catalog/state provenance split |
| Observable/recoverable | Yes | source-verified | state is returned verbatim |

## Stage trace

- Tool/schema: `get_observation` (observe domain) built by `buildObservation`.
- Registration/availability: registered through the observe registry; always available.
- Handler: serializes the live `FarmState` plus derived summaries.
- Engine mutation: none (read-only).
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: reads state only; `assertStateInvariants` is enforced elsewhere.
- Observation/alert: the agent sees ids (crop ids, parcel ids, product ids) inside state records.
- Ledger/NAV: NAV summary included via the standard snapshot.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.

## Assessment

The observation surface exposes state records that carry catalog *ids*. It does not label which values originated from the catalog versus which were computed, so the agent cannot directly see "this is a copied id" versus "this is a live catalog object". That distinction is enforced structurally (state is JSON) rather than shown. No defect in the exposure itself; the guard is the enforcement point, covered in stage 4.
