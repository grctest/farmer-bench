# Stage 9 — Repair and parts

Verdict: **Not functional** for the cutter. Repair quotes, downtime and the three tool paths are live generically, but there is no flower-cutter asset to quote or restore.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | `repairToolEntries` exposed once; no cutter target |
| Reachable | Fail | No machine id to repair |
| Executed | Fail | Quote and downtime functions have no cutter caller |
| Effective | Fail | No restored flower-cut condition/rate |
| Observable and recoverable | Fail | No cutter repair status or enabling tool |
| Settled and durable | Fail | No repair debit for the cutter |
| Repeatable and economical | Fail | No post-repair cut cycle exists |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Repair tools are exposed | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries:41` | Full/express/yard paths registered once | source-verified |
| Quote pricing is live | `src/farmbench/engine/machinery.ts#repairQuoteCents` | Prices from full-condition basis | source-verified |
| Downtime is published | `src/farmbench/engine/machinery.ts#repairDowntimeDays` | Published band for known machines | source-verified |
| Resale basis is stable | `src/farmbench/engine/machinery.ts#withRecomputedResale` | Single condition/resale write | source-verified |
| Design intent covers repair | `lat.md/machinery-labor.md:11` | Repair documented; no flower implement | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic repair tools are provider-visible; no cutter id is admissible.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** `repairToolEntries:41` handlers resolve catalog machines; cutter unresolved.
4. **Engine mutation.** Quote/debit/restore paths run for existing machines only.
5. **Scheduler / Night caller.** Night pass clears ready repairs; no cutter repair job.
6. **Persisted state + invariants.** No cutter repair stamp.
7. **Observation / alert.** `buildObservation:2280` has no cutter repair notice.
8. **Ledger / NAV settlement.** No repair debit or NAV restoration for the cutter.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCUT-12 (Medium). Once the catalog row exists, verify that a rejected quote consumes nothing and that restored condition matches the quote before the next cut. See `findings-and-fixes.md`.
