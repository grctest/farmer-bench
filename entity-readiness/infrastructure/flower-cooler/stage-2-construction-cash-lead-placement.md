# Stage 2 — Construction: cash, lead and placement

Verdict: **Not functional**. No build action prices a cooler, applies a lead time or produces a condition-100 structure with a resale/NAV basis; no duplicate-build rollback can be exercised.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No cooler build argument or kind |
| Reachable | Fail | No kind/cash target in `infrastructureToolEntries:100`/`storageToolEntries:1388` |
| Executed | Fail | No handler mutation |
| Effective | Fail | No structure created; no placement gate |
| Observable and recoverable | Fail | No build notice or enabling tool |
| Settled and durable | Fail | No construction ledger post |
| Repeatable and economical | Fail | No build cycle to repeat |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Ledger is single cash authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced postings only; no cooler debit | source-verified |
| Registration is bounded | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset:241` | Known kinds only | source-verified |
| Field-blocking gate is live | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField:734` | Failed assets block field work; no cooler kind | source-verified |
| Opening resale basis pattern exists | `src/farmbench/engine/scenario.ts#STRUCTURES:83` | Structures carry `condition` and `resaleValueCents` | source-verified |
| Design intent requires construction cost | `lat.md/invariants.md:11`, `lat.md/finance.md:11` | Ledger/NAV rules documented; no cooler cost | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `build_*` infrastructure/storage tools are generic; no cooler input.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no cooler prerequisite.
3. **Handler.** No cooler build handler branch.
4. **Engine mutation.** `addInfrastructureAsset:241` cannot create an unknown kind.
5. **Scheduler / Night caller.** No construction work order for a cooler.
6. **Persisted state + invariants.** No structure row; `assertStateInvariants:102` has nothing to validate.
7. **Observation / alert.** No build-ready or duplicate-build notice.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` posts no construction cost.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-01 and FCOOL-06 (High). Fix: add a priced `flower_cooler` kind and a build action that debits once, applies the lead, sets condition 100 and refuses duplicate/blocked placement. See `findings-and-fixes.md`.
