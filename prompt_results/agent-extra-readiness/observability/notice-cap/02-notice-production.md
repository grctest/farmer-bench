# Stage 2 — Notice production

Persona step: find the systems that emit notices and how `uniqueNoticeId` marks each event.

## Source-verified emitters

Notices are emitted across engine systems, e.g.:
- `machinery-system.ts:499-510` (`MACHINE_GROUNDED`), `:536-546` (`SAFETY_INCIDENT`), `:1434` (fuel reserve), machinery lay-up `:1612-1625` (`MACHINE_LAID_UP`);
- `automation.ts:73,180,261` (`AUTOMATION_RULE_ADVISORY`, `IRRIGATION_POWER_UNAVAILABLE`);
- `animal-enterprises.ts:420,465,647,838,933` (pond/livestock notices);
- `emergency-response.ts` (`openIncident` id `INC-…` plus `NOTICE-…`, `lat.md/runner-scripts.md#Emergency response playbooks`).

`id` allocation uses `src/farmbench/core/ids.ts#uniqueNoticeId:182-187` → `uniqueId:134-143`: if the base id is unused it is returned verbatim; otherwise suffixes `-2`, `-3`, … are tried until unused. `lat.md/core-primitives.md#Identifiers` documents the `-2` suffix rule.

`src/farmbench/engine/observe-views.ts#buildObservationTail:2964-2977` maps each notice to `NoticeObservation` with `id`, `code`, `message`, `day`, `yearIndex`, `phase`, `date`, and optional `enablingTool` from `noticeEnablingTool(code)` (`observe-alerts.ts:2310-2316`, backed by `NOTICE_TOOL_BY_CODE:2208-2310`).

## Runtime probe (seed 1)

Three `end_phase` transitions produced 6 notices (natural chain-window/finance notices). A synthetic burst of 150 notices with code `MACHINE_BREAKDOWN` was accepted by `buildObservation`; all synthetic ids survived dedup because each base was unique.

## What works / what is broken

- **Works**: notice ids are unique against existing notices; production systems are live and id-carrying.
- **Broken / missing**: `MACHINE_GROUNDED` is emitted by `machinery-system.ts:499-510` but absent from `NOTICE_TOOL_BY_CODE`, so its observation entry has no enabling tool even though its message names `repair_machine`. Probe confirmed `MACHINE_GROUNDED` notices were not counted as actionable.
- **Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2208-2310`).
