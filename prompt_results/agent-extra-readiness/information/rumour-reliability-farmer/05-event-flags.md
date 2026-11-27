# Stage 5 — Event flags

## Question

Does attending an event grant a knowledge flag that reaches decision-relevant state and persists through the season?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` says `FARM_EVENT_OFFERS` and `attendEvent` model event attendance; the `attend_event` tool description promises it "Consumes owner hours and a fee, and grants a permanent knowledge flag that reduces the relevant risk rate" (`src/farmbench/tools/registry/info-events.ts:31-32`). `lat.md/state-seams.md#Herds, community, and compliance` covers optional state seams; `infoNetwork` is one such extension (`src/farmbench/engine/state/types.ts:226-231`).

## What works

- Attendance is a real state mutation, not a notice: the handler `invoke` at `src/farmbench/tools/registry/info-events.ts:33-86` calls `payCash` (balanced ledger debit to professional_fees + cash credit), `addOwnerHours`, and `withInfo` to write `knowledgeFlags`. The `--seed 1` probe observed cash `10000000 → 9940000` (−6000 = the `grain_rescue_training` fee) and `knowledgeFlags: [] → ['grain_rescue_training']`.
- The flag is deduplicated: a second `attend_event` for the same id returned `ALREADY_ATTENDED` with the flag id (`info-events.ts:49-56`). The `recorded: true` field in `AttendedEvent` is returned in the tool data, so the agent sees confirmation.
- The flag persists: after 8 phase advances through `end_phase`, both `state.extendedSystems.infoNetwork.knowledgeFlags` and `get_info_network.knowledgeFlags` still contained `grain_rescue_training` (`evidence/probe3.out.json`). The five published offers each name a concrete flag id (`pesticide_licence`, `cdl_renewal`, etc., `info-network.ts#KNOWLEDGE_FLAG_REDUCTION:476-482`).
- Preconditions are state-derived, not caller-trusted: owner hours use `MAX_OWNER_WORK_HOURS_PER_DAY - ownerHoursToday(state)`, cash uses `state.finance.cashCents`, and phase uses `state.clock.phase` (`info-events.ts:57-62`), so an agent cannot fabricate attendance.

## What is broken or missing for an AI agent

- **The flag reaches state but never a decision.** `knowledgeFlags` appears in only six places in `src/`: the state type (`state/types.ts:229`), the `attend_event` writer (`info-events.ts:50,73,74,78`), and two read-only echoes (`info-advice.ts:230` and `info-economy.ts#informationNetworkSnapshot:132`). Grep finds no risk rate, work order, scheduler, settlement or scoring consumer. The flag is therefore a stored label with no behavioral effect — stage 6 is where this becomes the headline defect.
- **The "permanent" claim is only as permanent as an optional seam.** `extendedSystems.infoNetwork` is canonically omitted when absent, and `readInfo` defaults to `{ rumours: 0 }` (`src/farmbench/tools/registry/info-common.ts:17`), so the flag lives in an optional extension with no invariant validating its vocabulary (`lat.md/invariants.md#Foundation and extra` lists many seam validators but not `infoNetwork`). An unknown flag id written by a future tool would not be rejected.
- **Attendance fee is a pure cost with no in-sim payoff.** Since the flag changes nothing, the agent's rational move under the current contract is to never attend: the probe shows a guaranteed −6000 cents and +3 owner hours for a label that affects no risk. The advertised mechanic is economically dominated.

## Fix

1. Wire the stored flags into at least one live risk path (stage 6 fix 1) so attendance has a payoff and the "permanent flag reduces risk" promise becomes true.
2. Add an `assertInfoNetworkState` validator (registered in `src/farmbench/engine/state/invariants-extra.ts`) that checks `knowledgeFlags` against the published `KNOWLEDGE_FLAG_REDUCTION` key set.
3. Emit an `event` opportunity in `buildObservation` filtering `FARM_EVENT_OFFERS` by the current phase and the remaining owner-hour/fee budget, so the agent sees attendance as an available action when it is actually possible.

## Evidence citations

`src/farmbench/tools/registry/info-events.ts#invoke:33-86`, `src/farmbench/engine/info-network.ts#AttendedEvent:350`, `#FARM_EVENT_OFFERS:428`, `#attendEvent:386`; `src/farmbench/engine/state/types.ts:226-231`; `src/farmbench/tools/registry/info-common.ts:17-26`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot:127`; `src/farmbench/tools/registry/info-advice.ts:230`; probes `probe.out.json` (`eventAttendance`), `probe2.summary.json`, `probe3.out.json`; `lat.md/information-programs.md#Advice and rumours`.
