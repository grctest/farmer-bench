# Dairy-cull and replacement farmer audit

Persona: a herd-turnover manager whose edge is the replacement ladder - culling on value, sourcing replacements, and keeping stalls filled with productive milkers over a 365-day season.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged).

- **Technical result:** the cull/replace loop is wired end to end in source. Cull class, lateness, weight and condition value are state-derived; caller prices are ignored and caller class/lateness can only worsen a quote. Sale outlets share one authoritative gate. The one confirmed defect is a purchase-pricing asymmetry (DC-01).
- **Economic result:** **not established.** No authorized runtime probe was run, so no seed is claimed profitable or unprofitable. The fixed evidence setup (seed 42, current ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days) is recorded but **not re-probed**.

## Enhancement pass

Re-verified all four original findings against current source: 4 confirmed, 0 corrected, 0 invalidated, 0 new. DC-01's scope was tightened (a numeric `lactationDay` is honoured even without `lactating:true`, and the herd is booked at heifer value). Verdict unchanged; details in `findings-and-fixes.md` and `verification.md`.

## Evidence setup

| Field | Value |
|---|---|
| Seed | 42 (fixed setup; not re-probed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Livestock detail | `individual` (single mode default) |
| Runtime | **not re-probed** (source audit only) |

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 | [stage-2-cull-signals.md](stage-2-cull-signals.md) | Functional (source) |
| 3 | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) | Partial - DC-01 |
| 4 | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) | Functional (source) |
| 5 | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) | Functional (source) |
| 6 | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) | Advisory only |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Not established |

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings
- [verification.md](verification.md) - what was and was not verified

## Finding counts

Critical 0 / High 1 / Medium 0 / Low 3.

## Scope

Agentic farming operations only. The farmer's home life and succession planning are out of scope. Mate selection, ration formulation, health programmes and milk processing are out of scope except where a turnover decision changes them.
