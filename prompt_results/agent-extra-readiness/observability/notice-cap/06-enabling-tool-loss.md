# Stage 6 — Enabling-tool loss

Persona step: check whether a dropped notice may be the one carrying an enabling tool, given notices have no severity field.

## Source-verified

`NoticeObservation` (`src/farmbench/engine/observe.ts:1247-1260`) has `id`, `code`, `message`, `day`, `yearIndex`, `phase`, `date`, `enablingTool?` — **no severity field**. `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2208-2310`) is a flat map with no priority ordering. The cap keeps the last 100 actionable notices (`observe-views.ts:2983`), so any actionable notice older than the most recent 100 is dropped regardless of what tool it carries.

## Runtime probe (seed 1)

150 synthetic `MACHINE_BREAKDOWN` notices (tool `repair_machine`): 50 tool-bearing notices were dropped (`NOTICE-A-000`…`NOTICE-A-049`), all 100 visible carried the tool. A separate probe with `MACHINE_GROUNDED` showed those notices were classified passive because the code is unmapped, so no enabling tool was advertised at all.

## What works / what is broken

- **Works**: actionable notices are prioritised over passive ones, so a passive burst cannot crowd out tool-bearing notices.
- **Broken**: (1) an actionable burst >100 still drops enabling-tool notices with no severity-based triage; (2) `MACHINE_GROUNDED` — precisely the notice advising repair — has no enabling tool because the code is missing from `NOTICE_TOOL_BY_CODE`.
- **Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to the map; add a bounded `severity` field to `NoticeState`/`NoticeObservation` and sort actionable notices by severity before the last-N slice (pure notices from emitters can default to medium so hashes stay stable only if the field is omitted for existing notices).
