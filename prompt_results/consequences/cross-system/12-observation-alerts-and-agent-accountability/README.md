# Consequence audit — observation, alerts and agent accountability

Static source audit of `prompts/consequences/cross-system/12-observation-alerts-and-agent-accountability.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-28. No test, lint, typecheck, `lat check`, full check, live provider or fixed-seed dispatcher probe was run.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` not executed: source-only pass) |
| Ruleset | Current working tree, 2026-12-28 (uncommitted snapshot; git metadata read-only) |
| Opening scenario | Standard 365-day crop year, all active domains derived from state |
| Observability / detail | `full` default; `noisy`, `delayed` and `missing` traced from source where truncation matters |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days considered for long deadlines / legacy claims |
| Runtime probes | None performed (authorization not requested; prompt forbids probes unless explicitly authorized) |

## Verdict

**Overall: Partially functional.**

- **Technical support: Partially functional.** The observation core, alert construction, enabling-tool validation, prompt slice, dispatcher refusal classification, result bounding, notice dedup and projection/settlement separation are all live and wired end to end. The chain still has accountability gaps on reduced observability, notice severity, the fail-closed strict validation helper, the frost-parity assertion, structured deadline fields on progressive alerts and the >25-critical-alert truncation floor.
- **Economic result: Not verifiable.** No fixed-seed dispatcher probe was run. Source shows every sale/disposal gate reads persisted state and never an alert flag, and that projections are excluded from settlement, so no economic bypass was found in source; the economic statement remains unconfirmed at runtime.

## Evidence classes used

- **source-verified** — read directly in the current `src/` tree, with the caller chain followed by hand.
- **committed-artifact** — documentation/config claims that exist in the tree but are not themselves evidence of runtime behaviour.
- **runtime-probed** — none in this pass (no probe authorized or executed).
- **historical** — prior `prompt_results/` reports, used only as leads.

## Technical findings summary

| Id | Severity | Finding (source-verified unless noted) |
|---|---|---|
| F-01 | Medium | `missing` observability silently drops `alerts` and `deadlines` (20% per id) with no alert/deadline count published; only `noticesShown` is surfaced. |
| F-02 | Medium | Notice path does not publish a severity: `noticeSeverity` is computed then discarded by the observation notice mapper, and the 100-notice cap ranks by pond-only priority plus recency, not severity. |
| F-03 | Medium | `validateRegisteredToolReferenceStrict` (fail-closed `UNKNOWN_TOOL`/`EMPTY_REFERENCE`) has zero callers; live callers use `validateRegisteredToolReference`, which passes references through before `installRegisteredToolNames`. |
| F-04 | Low | `assertFrostHarvestGateParity` still has zero production callers (`lat.md/weather.md` describes it as pinning parity). |
| F-05 | Low | `truncatePromptToFloor` keeps only 8 critical alerts plus the trim-dropped set: with more than 25 critical alerts, critical alerts 9..25 vanish from the floor payload and from `droppedCriticalAlertIds`. |
| F-06 | Low | `domainAlert` cannot carry `deadlineDay`; several window alerts (broiler heat window, colostrum, withdrawal, herd heat) have no structured deadline. |
| F-07 | Low | `get_notices` returns raw `state.notices` without the observation's `enablingTool` mapping or severity. |
| F-08 | Low | `observationDelta` drops the `observability` metadata block, so `get_observation({mode:'delta'})` at reduced observability loses the missing-record note. |
| F-09 | Low | `truncatePromptToFloor`'s `deadlines` slice assumes `observation.deadlines` is sorted, but the forced-window row is appended after the sorted list and is the first row dropped from the floor. |

## Coverage caveats

- No runtime probes, seeds 2 and 3, or 730-day runs were executed; all progression, rollover and repeatability statements are source-derived.
- Only observation/accountability was audited. Production, weather and valuation appear only where they couple to a warning path (e.g. the frost gate, sale gates, `computeNav`).
- The 200-name tool slice and the 12,000-character prompt budget were analysed statically from constants and trim ordering; no real "busy day" prompt was constructed.

## Files in this folder

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
