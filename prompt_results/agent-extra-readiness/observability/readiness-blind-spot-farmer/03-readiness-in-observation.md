# Stage 3 - Readiness in observation

**Question:** does the `Observation` carry the due chore, the due day and any
blocked capability?

**Verdict: PARTIAL.** It carries reason tokens, one aggregate due day and one
generic tool. It carries no blocked capability and no per-reason attribution
(H1, H2, H3, L6).

## Design-doc expectations

- `lat.md/tools.md` (Observations): a compact `readiness` view reports each
  employed hand's role, skill, fatigue and certifications "alongside per-herd
  care-due reasons".
- `lat.md/community-welfare.md#Animal care`: care tasks are recorded, aged and
  checked against welfare expectations.

## Evidence

`src/farmbench/engine/observe.ts#HerdCareObservation` (observe.ts:1927-1949)
declares:

```
herdId, due: readonly string[], neglected, withdrawalTicks,
disease?, housingHeadroom, beddingAgeDays?, dueDay?, dueYearIndex?,
enablingTool?, blockedCapabilities?, alternatives?
```

`src/farmbench/engine/observe-views.ts#herdCare` (4762-4821) populates:
`herdId`, `due` (= `careStatus.reasons`), `beddingAgeDays`, `neglected`,
`withdrawalTicks`, `disease`, `housingHeadroom`, `diagnostics`,
`enablingTool` = `validateRegisteredToolReference('husbandry_task')`
(4569, 4815).

`src/farmbench/engine/observe.ts#herdCareWithDueDay` (3794-3845) adds a single
`dueYearIndex`/`dueDay` from the minimum over all reasons.
`CARE_DUE_INTERVAL_DAYS` (3786-3792) knows only `feed`, `water`, `bedding`,
`vet`, `inspection`; every other reason is stamped `now` (3812-3815).

The view is assembled at observe.ts:4625-4635 and returned by
`buildObservation`; `get_observation` returns it (observe.ts:315-380) and the
provider prompt embeds the whole observation as JSON
(`src/farmbench/providers/prompt.ts:626-628`).

## What works

- The row is derived from live state each round; there is no cached hidden counter.
- Herds needing attention are filtered in (care reasons, health < 70, empty
  reserves, disease, treatments) at observe-views.ts:4762-4769.
- `dueDay` arithmetic is one-based and handles year rollover
  (`tests/unit/engine/enh-slice-12.test.ts` pins day 1, never day 0).

## What is broken or missing

- The reason tokens are not the exact chore: four are not accepted task ids (H1).
- One `dueDay` for all reasons; reasons with no interval contribute today's
  date to the minimum and are otherwise unattributable (H2).
- `enablingTool` is always `husbandry_task` regardless of reason; no action or
  argument hint (H4, M1).
- `blockedCapabilities`/`alternatives` are declared and never emitted (H3).
- `neglected` is a boolean without the `healthPenaltyPerDay` magnitude (L6).
- The row is the last section of the observation and is not preserved under
  truncation (M7).

## Fix

Publish per-reason rows `{reason, task, dueYearIndex, dueDay, enablingTool,
alternatives}` from `herdCareWithDueDay`, and fill alternatives from the same
gates `husbandry_task` uses. See [findings-and-fixes.md](findings-and-fixes.md)
H1-H3, M7, L6.
