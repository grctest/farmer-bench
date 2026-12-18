# IPM threshold-scout farmer — agent-readiness audit (v6 re-run)

**Audit kind:** source-only audit. No tests, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run. Every material claim below is labelled **source-verified**, **committed-artifact**, **historical**, or **runtime-probed**; there are no `runtime-probed` claims in this report.

## Overall verdict

**Partially functional.**

The threshold-scout persona's public surface is real: `scout_field` / `scout_field_visit` persist bounded, costed scouting records; degree-day, leaf-wetness and economic-threshold helpers are live and are consumed by the spray-booking gate; `spray_field` enforces inventory, label and resistance gates and `applySprayWorkOrder` settles inventory, efficacy, REI, carryover and resistance; beneficial releases and mechanical weeding mutate real state; harvest and sale settle persisted lot quality into cash and NAV. Three defects keep the narrower IPM loop from being cleanly functional: the advisory treatment decision that gates spraying is computed from *today's* degree-days (and can borrow a persisted disease pressure for an insect/weed profile), so it systematically reads "do not treat"; the threshold decision is checked only at booking and never re-checked at activation or resume; and a zone-scoped scout persists a field-level pressure record. An above-threshold scouting alert also prices the crop at a flat 100,000¢/acre instead of the crop's catalog value, so it can tell the agent to spray below the true economic threshold.

Technical support and economic viability are reported separately below. Nothing in this source-only audit demonstrates that threshold discipline pays for itself, or that it beats calendar spraying or no treatment.

## Separate results

### Technical support

**Partial.** All seven stage groups are exposed and reachable from the canonical opening and dispatch through real handlers. The principal weaknesses are in the advisory→gate hand-off (stages 2–4) and in observability of freshness windows (stages 1–4), not in registration or reachability. Work orders bind resources and settle once; rejected paths return specific codes with enabling tools; scouting and beneficial records are invariant-checked.

### Economic result

**Not demonstrated.** The source wires pest pressure into daily quality, harvest value factor, lot value, sale cash and NAV, but there is no committed 365-day persona lane, calendar-spray arm or no-treatment arm that isolates the marginal return to threshold discipline. The only committed full-year artifact, `docs/reference/scripted-year-baseline.json` (dated evidence, ruleset `standard`, seed set 1/2/3), records three `completed` attempts with `profitable: false`, profit −23,045,970 / −27,508,202 / −16,597,981 cents and `harvestedCropLots: 0` (**committed-artifact**). That is dated evidence, not proof of today's behavior, and it is not a persona-specific counterfactual.

## Persona record

| Item | Value |
| --- | --- |
| Seed | `1` (canonical committed base seed; no run executed) |
| Ruleset | `realism_v1` (the single ruleset; `src/farmbench/engine/run-config.ts#DEFAULT_RUN_CONFIG.rulesetId`) |
| Opening scenario | `standard` canonical opening: one leased field `F-001`, 40 acres, two realism zones `Z-01`/`Z-02`, 10,000,000¢ opening cash, opening inventory with **no** crop-protection product (**source-verified**) |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Persona scope | scouting, threshold advice, chemical treatment only when justified, mode rotation, beneficials and mechanical weed alternatives; no livestock work, trade, processing or land expansion |

No fixed-seed dispatcher probe was authorized, so this record documents the intended persona configuration only; runtime behavior was **not re-probed**.

## Stage verdicts

| # | Stage | Technical verdict | Document |
| --- | --- | --- | --- |
| 1 | Orientation | Fully functional | [01-orientation.md](01-orientation.md) |
| 2 | Scouting | Partially functional | [02-scouting.md](02-scouting.md) |
| 3 | Thresholds | Partially functional | [03-thresholds.md](03-thresholds.md) |
| 4 | Treatment | Partially functional | [04-treatment.md](04-treatment.md) |
| 5 | Alternatives | Fully functional | [05-alternatives.md](05-alternatives.md) |
| 6 | Trajectory | Partially functional | [06-trajectory.md](06-trajectory.md) |
| 7 | Profit | Partially functional (economics not demonstrated) | [07-profit.md](07-profit.md) |

## Findings summary

Full detail with exact symbol-level fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Prior-audit status reconciliation: [verification.md](verification.md#resolved-since-prior-audit).

| Severity | Id | Summary |
| --- | --- | --- |
| High | IPM-03 | Free-scout treatment decision uses daily degree-days (and a cross-guild persisted disease pressure), systematically blocking justified insect/weed sprays; latest-record rule lets a walk override a paid visit |
| High | IPM-06 | `pestObservationAlerts` prices thresholds at a flat 100,000¢/acre because `buildObservation` passes no catalog; low-value crops get "spray" alerts below the true economic threshold |
| Medium | IPM-01 | Spray threshold is checked at `spray_field` booking only, not at activation or resume (prior open item, re-verified) |
| Medium | IPM-02 | Zone-scoped `scout_field` persists a field-level pressure/treatment record consumed as a whole-field spray credential (prior open item, re-verified) |
| Medium | IPM-04 | Three undisclosed freshness windows disagree: 7-day advisory pressure/alerts, 14-day efficacy, 45-day spray booking |
| Medium | IPM-05 | Walk-then-paid-visit on the same field/day can mint duplicate scouting ids and fail `INVARIANT_VIOLATION`, dropping the paid visit |
| Medium | IPM-07 | `scout_field` persists un-noised pressure with fixed 0.08 uncertainty while returning noisy values; alerts and fallback gate consume the persisted exact value |
| Medium | IPM-10 | No committed 365-day persona / calendar-spray / no-treatment counterfactual establishes profitability of threshold discipline |
| Low | IPM-08 | `projectResistanceTrajectory` has no live caller or tool surface |
| Low | IPM-09 | `fieldMoaResistance` omits the documented per-pass same-mode accrual; doc/source drift on spray resistance |

**Counts:** Critical 0, High 2, Medium 6, Low 2 (10 findings total).

## Files

- `README.md` — this index.
- `01-orientation.md` … `07-profit.md` — one document per section-3 stage, each with an evidence matrix and the complete trace.
- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- `verification.md` — how each material claim was checked, what could not be checked, and resolved-since-prior-audit status.
