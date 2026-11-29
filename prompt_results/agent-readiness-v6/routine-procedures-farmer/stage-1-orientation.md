# Stage 1: Orientation — routine-procedures-farmer

## Stage verdict

Partially functional (Medium RP-02)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `get_herd_status`/`get_welfare_report`/`get_observation` registrations | source-verified |
| Reachable | Herd/livestock prerequisites | source-verified |
| Executed | Status/welfare handlers reach real reads | source-verified |
| Effective | History, eligibility, due follow-ups, qualifications published; follow-up alert absent | source-verified |
| Observable | Procedure score in welfare/observation; no follow-up alert (RP-02) | source-verified |
| Settled | Read-only stage | source-verified |
| Repeatable | Bounded history | source-verified |

## Trace (source-verified)

Procedure history, species eligibility, operator qualifications and next actions are discoverable, but a complication's `followUpDueDay` is written with no reader, so no alert tells the agent a follow-up is due (RP-02).

## Positive path

An agent sees a qualified operator list and procedure history.

## Negative / guard path

A due follow-up produces no alert (RP-02).

## Exact source symbols

- `engine/observe.ts#buildObservation`
- `engine/routine-husbandry.ts:19,268`
- `engine/livestock-welfare.ts#procedureSaleMultiplier`

## Stage finding

**RP-02 (Medium):** follow-up deadline has no reader.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
