# Stage 7 — Outcome and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Run the defensive loop through day 365 including a denied/late claim and an unmitigated incident; verify solvency, result-code reachability, invariant durability and a second policy/claim cycle.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | source supports claim/incident/settlement loops. | source-verified |
| Reachable | Gates on real policy/event/incident state. | source-verified |
| Executed | Handlers and Night systems run. | source-verified |
| Effective | State-derived indemnities; bounded incident loss (F16-02). | source-verified |
| Observable/recoverable | `TOOL_RESULT_CODES` and notices disclose outcomes. | source-verified |
| Settled/durable | `assertStateInvariants` across ticks/year boundary. | source-verified |
| Repeatable/economical | Second cycle proposed but not re-probed; economic survival not measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** claim/incident/finance tools.
- **Registration and availability predicate:** Policy/event prerequisites.
- **Handler:** Claim/incident handlers mutate state and post ledger entries.
- **Engine mutation:** Insurance/incident/finance Night systems settle.
- **Scheduler / Night caller:** Canonical runTick Night composer.
- **Persisted state and invariants:** Dedupe keys; `assertStateInvariants`.
- **Observation / alert:** Result codes and enabling tools via `TOOL_RESULT_CODES`.
- **Ledger / NAV / settlement:** One posting per event; NAV includes receivables/liabilities.

Exact source symbols: src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES; src/farmbench/engine/scoring.ts#bankruptcyReason; src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/observe.ts#buildObservation.

## Positive path

Run two policy/claim cycles; assert solvency, deduplicated postings and durable invariants.

## Negative / guard path

Miss an incident deadline twice; assert bounded loss behavior is disclosed (F16-02).

## Findings raised in this stage

None; economic survival not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no solvency margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
