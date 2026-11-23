# Stage 7 — Feedback

## Question

After a chore, does readiness update so the agent can confirm resolution?

## Intended contract (docs)

`lat.md/tools.md#Observations` says the provider loop rebuilds the observation per round, implying the agent can re-read readiness to verify a chore cleared.

## What works

- Feedback on the **reason list** is live and immediate. Seed-1 probe: after `husbandry_task task=feed`, `get_observation` readiness changed `due` from `[feed, feed_reserve_empty, water_reserve_empty]` to `[feed_reserve_empty, water_reserve_empty]`, and `neglected` stayed consistent. `careStatus.lastFedDays` went `3 → 0`, so the underlying ledger is the single source of truth for both action result and observation (`care.ts:213-258`; `observe.ts:824`).
- The action result itself returns a fresh `careStatus` (`animal-care.ts:485-489`), giving an immediate post-chore snapshot without another tool call.

## What is broken or missing for an AI agent

- **Feedback is only partial.** In the due-day probe at day 17, after `husbandry_task task=feed`, `care.lastFedDays: 0` but `care.neglected: true` and `reasons` still `[water, inspection, feed_reserve_empty, water_reserve_empty]`. The `feed_reserve_empty`/`water_reserve_empty` reasons are not cleared by `husbandry_task` — they require `manage_livestock action=feed` / `manage_water` (Stage 6). Readiness still names no enabling tool, so the agent sees a reason that will not go away under the tool it was led to use.
- **`withdrawalTicks` and `housingHeadroom` update only through their own paths**; there is no "resolution" semantics in readiness — `due` is recomputed from scratch each observation, so the agent cannot see *what changed* or confirm that a specific action caused it, only that a string disappeared.
- With no due day in readiness (Stage 3), the agent also cannot express "feed is now due again in N days" — it can only rediscover the reason when it crosses the hard-coded threshold in `careStatus` (feed > 1, water > 1, inspection > 14; `care.ts:221-239`).

## Fix

1. Include a per-reason `resolvedBy` / `enablingTool` in readiness so a remaining reason tells the agent which tool clears it.
2. Add `lastResolvedDay`/`dueDay` to `HerdCareObservation` so the agent can see the ledger stamp move and a future due date, turning recomputation into confirmable feedback.
3. Emit a one-shot `care_resolved` notice from `husbandry_task` naming the chore and herd, so feedback is explicit rather than inferred from a shrinking string list.

## Evidence citations

`src/farmbench/engine/care.ts#careStatus:213-258,221-239`; `src/farmbench/engine/observe.ts#buildObservation:813-855`; `src/farmbench/tools/registry/animal-care.ts:485-489`; seed-1 probes `probe.ts` `stage7_feedback` (`due_after`, `neglected_after`) and `probe-due-day.ts` (`husbandry_task_result_care`); `lat.md/tools.md#Observations`.
