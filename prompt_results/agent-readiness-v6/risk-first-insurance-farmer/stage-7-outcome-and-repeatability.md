# Stage 7 — Outcome and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F16-02).

## Scope

Defensive loop through day 365 including a denied/late claim and an unmitigated incident; solvency, result-code reachability, invariant durability, second policy/claim cycle. Survival reported separately from technical support.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All defensive tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Typed validation precedes harness faults; enabling tools named. | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`; `runner/dispatcher.ts#invokeTool` | source-verified | Pass |
| Executed | Claim/incident/settlement handlers traced to engine mutations. | `emergency-response.ts`; `insurance-engine.ts`; `finance/` | source-verified | Partial |
| Effective | Late/denied claims and incidents change state, but unmitigated incident stops accruing (F16-02). | `emergency-response.ts#advanceIncidentsNight:451-506` | source-verified | Partial |
| Observable / recoverable | Alerts with deadlines and enabling tools. | `observe-alerts.ts#noticeEnablingTool`; `observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Invariants asserted after mutation/tick/year boundary by construction. | `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; **no fixed-seed 365-day run**, so survival not measured. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** policy/incident/payable state.
- **Handler:** verified per stage.
- **Engine mutation:** coverage, claims, incidents, settlements persisted.
- **Scheduler / Night caller:** canonical Night passes for insurance, obligations, incidents.
- **Persisted state / invariants:** invariant-bound records; no runtime confirmation.
- **Observation / alert:** typed codes and enabling tools.
- **Ledger / NAV / settlement:** single postings; terminal payout gated.

## Positive path (proposed, not executed)

Fixed-seed defensive run: enroll, keep payables, file timely claims, respond to incidents, end solvent with positive small profit.

## Negative / guard path (proposed, not executed)

Miss a claim deadline and an incident; assert denial code and bounded loss accrual (currently single charge per F16-02).

## Findings touching this stage

- **F16-02 (Low)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/solvency **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
