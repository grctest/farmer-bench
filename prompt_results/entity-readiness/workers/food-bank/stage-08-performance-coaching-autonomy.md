# Stage 8 — Performance, coaching and autonomy

The agent can read standing, but there is no donation record, no next enabling action for the outlet, and the food bank has no simulated accept/refuse/cap decision. A failed unsafe donation does not exist as a distinguishable outcome.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Agent can see standing | source-verified | `get_community` (`tools/registry/community.ts:139-150`), `get_reputation` (`:99-135`), `communityReport` (`engine/community.ts:263-297`) | Pass |
| Agent can see donation record | source-verified | No donation field in `engine/state/*`, `scoring.ts`, `ledger.ts`, `observe.ts` or `observe-views.ts`; `donate` data payload only echoes neighbour/product/quantity/standingGain (`:609-619`, `:654-664`) | **Fail** |
| Next enabling action disclosed | source-verified | `neighbourSaleBlock` supplies `enablingTool` for sale gates (`community.ts:214-260`); `communityAlerts` supplies `respond_to_complaint` (`:974-1005`); no donation enabling tool | Partial |
| Consistent safe donations improve standing | source-verified | Each successful product call `+8` (`community.ts:603-608`); bounded by `clampStanding` (`:443-450`); no safety prerequisite, so "safe" is not distinguished | Partial |
| Food-bank autonomy (accept/refuse/cap) simulated | source-verified | `donate` always returns `OK` once neighbour/lot/quantity/cash checks pass (`community.ts:609-619`, `:654-664`); no counterparty decision helper exists | **Fail** — rubber stamp |
| Failed unsafe donation does not silently improve standing | source-verified | No unsafe-lot rejection path exists (FB-01); every accepted donation grants standing | **Fail** |
| Coaching/performance link | source-verified | `worker-performance.ts` scores tasks, not donations; `communityConductScore` (`community.ts:1008-1012`) averages neighbour standing into a conduct channel | Partial |

## Full operational trace

- **Public tool / action + exact schema.** `donate` (`tools/registry/community.ts:547-667`), `get_community`, `get_reputation`, `get_food_safety_status`.
- **Registration / availability predicate.** `communityToolEntries` at `:95`; `registry.ts:182`, `:432-441`, `:520-522`.
- **Handler.** `donate` success path always adds standing/reputation; no refusal branch.
- **Engine mutation.** Standing/reputation/inventory only. No `DecisionState`, no intake record, no notice.
- **Scheduler / Night caller.** Night complaint processing (`finance/lifecycle-night.ts:17-22`) can lower standing; no Night counterparty acceptance pass.
- **Persisted state + invariants.** `communityConductScore` (`community.ts:1008-1012`) exposes average standing; no per-transfer record.
- **Observation / alert.** `communityAlerts` (`community.ts:974-1005` → `observe-views.ts:2161`) only for complaints; `observe-views.ts:1075-1081` neighbours view omits `kind`/`name`.
- **Ledger / NAV settlement.** Standing NAV bucket as in stage 3/12; no donation receipt in ledger.
- **Exact source symbols / evidence class.** All **source-verified**.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | Tools present; no donation-specific status action |
| Reachable | Pass | Reads always available |
| Executed | Pass | Standing moves on success |
| Effective | **Fail** | No acceptor decision, no unsafe-failure state (FB-01/FB-06) |
| Observable + recoverable | **Fail** | No donation record or enabling tool (FB-04/FB-07) |
| Settled + durable | Partial | Standing persists; decision/record absent |
| Repeatable + economical | Partial | Unbounded repetition by arg variation (FB-04) |

Findings: **FB-01 (High)**, **FB-04 (Medium)**, **FB-06 (Medium)**, **FB-07 (Low)**.
