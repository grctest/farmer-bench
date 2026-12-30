# 05 — Alerts

## Scope

Do alerts leak fidelity-derived values or hidden canonical truth?

## Runtime evidence (seed 1 and forced-omission seed)

`probes/probe-05-alerts-and-dependent-views.seed1.ts`
(`probe-05-alerts-and-dependent-views.seed1.out`):

- **Full**: 18 alerts on day 1 (no `expiresAtTick` on the day-1 set).
- **Noisy**: same 18 alerts; the seed-1 ambiguity draw did not add the
  optional `observability:ambiguous-alert`; expected on other seeds/days with
  probability 0.5. No alert message contains `reportKey`/fidelity values.
- **Delayed**: same 18 alerts; no time-limited future alerts exist on day 1
  to withhold. The delayed path withholds future alerts and reports the count
  in its notes (`probes/probe-01` source-verified behavior).
- **Missing**: 6 of 18 alerts are dropped by the 20% `withoutRecord` draw:
  `reserve:feed:H-001`, `machine:condition_service:corn_header_8row`,
  `machine:condition_service:planter_8row`,
  `species:H-001:check_brooder`, `species:H-001:manage_litter`,
  `species:H-001:mortality_pickup`.
- **Harness evidence only**: `window.unobservableCriticalAlerts` contains
  `{id: "reserve:feed:H-001", severity: "high", enablingTool: "manage_livestock",
  presentInPrompt: false}`. This is in `PromptWindow`, not the prompt string.

The forced-omission check used seed `probe-seed-3` (its 20% draw omits both
`F-001` and `H-001`). At that level the view reports `fieldsShown: []` and
`herdsShown: []` while the alert `reserve:feed:H-001` is still published.
This is the critical leak: an alert can name a herd that the `missing` level
has omitted.

## What works

- Alert bodies themselves do not carry fidelity metadata (`reportKey`,
  `level`) or hidden canonical values.
- The optional ambiguous alert is generic ("Conflicting records: the last
  field report and sensor reading disagree; re-check before acting.") and does
  not expose hidden truth.
- Hidden critical alerts are surfaced to harness evidence with
  `presentInPrompt: false`, so an accountability gap is not advertised to the
  agent as a present remedy.

## What is broken or missing

- **H2 (alert half)**: alert filtering is independent of the field/herd
  omission draw. At `missing`, an alert for an omitted herd/field can remain
  (reproduced with `probe-seed-3`).
- **Minor**: the optional noisy alert id is literally
  `observability:ambiguous-alert`, which tells the agent the fidelity
  mechanism exists; this is acceptable if the level is explicit, but it is
  a fidelity-derived identifier in a prompt alert.
- **Delayed alert filtering uses `expiresAtTick <= observation.tick`**, so on
  day 1 there is no difference from `full`; this stage's runtime evidence for
  delayed withholding is limited to source review (`lat.md/providers.md` and
  the unit tests `tests/unit/runner/agent-surface.test.ts`).

## Fix

- Drop alerts whose ids/data reference an omitted field or herd id (H2).
- Prefer a neutral alert id (`ambiguous-record`) if the fidelity mechanism
  should not be advertised; otherwise document it as intended.
- Add an integration test that forces a missing-draw omission and asserts no
  surviving alert mentions the omitted object.

## Evidence / status

- Probes: `probes/probe-05-alerts-and-dependent-views.seed1.out`,
  `probes/probe-01-baseline-and-prompt.seed1.out`.
- **Status: FAIL (H2 alert/dependent-view leak); alert message content itself
  is clean.**
