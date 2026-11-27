# Stage 10 — Winter lay-up and cold start

Verdict: **Not functional** for the cutter. Lay-up and cold-exposure machinery is live generically, but no cutter can be laid up, refused a hitch, or cold-started with a published penalty.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | `lay_up_machine` generic; no cutter instance |
| Reachable | Fail | No machine id to lay up |
| Executed | Fail | `applyMachineLayUp` runs only for owned catalog machines |
| Effective | Fail | No cutter un-lay transition or hitch refusal |
| Observable and recoverable | Fail | No cutter cold-start alert or retry path |
| Settled and durable | Fail | No lay-up fee for the cutter |
| Repeatable and economical | Fail | No second-winter cut cycle to repeat |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Lay-up mutation is live | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp:1541` | Sets lay-up stamps for known machines | source-verified |
| Cold exposure is live | `src/farmbench/engine/machinery.ts#applyMachineColdExposure` | Nightly condition loss with caps for known machines | source-verified |
| Cold-start risk is live | `src/farmbench/engine/machinery.ts#coldStartFailureRisk:1307` | Published penalty applied generically | source-verified |
| Design intent covers lay-up | `lat.md/machinery-labor.md:39`, `lat.md/weather.md:40` | Documents lay-up/gates; no flower cutter | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `lay_up_machine` is generic; no cutter target.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** Handler stamps a catalog machine; cutter unresolved.
4. **Engine mutation.** `applyMachineLayUp:1541` and `applyMachineColdExposure` mutate real machines only.
5. **Scheduler / Night caller.** Night pass runs generically; no cutter to expose.
6. **Persisted state + invariants.** No cutter lay-up stamp.
7. **Observation / alert.** No cutter cold-start disclosure.
8. **Ledger / NAV settlement.** No lay-up fee debit for the cutter.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCUT-12 (Medium). When the row is added, verify that a laid-up cutter cannot be hitched and that an `unlay_machine` transition exists; the current generic lay-up path has no flower-specific activation gate. See `findings-and-fixes.md`.
