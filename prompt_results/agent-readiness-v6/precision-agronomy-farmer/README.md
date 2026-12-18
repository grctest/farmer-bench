# Precision-agronomy / data-driven crop farmer — agent-readiness audit (v6 re-run)

**Audit kind:** source-only audit (no tests, no full check chain, no live model provider, no runtime probe).
**Evidence classes used:** `source-verified`, `committed-artifact`, `historical`. No `runtime-probed` claim appears in this report because no runtime probe was authorized or run.

## Overall verdict

**Partially functional.**

The information-economy surface is broadly registered, reachable and state-writing: sensors, subscriptions, paid scouting, soil tests, precision-grid prescriptions, variable-rate application, imagery, variable-rate irrigation, beneficial releases, wildlife controls and strip trials all exist as real tools with engine handlers. However, the persona's edge is not yet demonstrably profitable or even fully effective:

- the engine's own strip-trial variety decision is arithmetically unreachable inside a 365-day horizon, and its settled output is not readable by any tool;
- `set_variable_irrigation` lets the caller grant up to 1.5× effective water on every zone while pumping is metered on the unmultiplied depth;
- pending precision-grid prescriptions are persisted before lab results and are readable through `get_fields`;
- no committed counterfactual, lens or persona lane proves that any information purchase pays, and the only committed 365-day reference attempts are all unprofitable with zero harvested crop lots (dated artifact).

## Separate results

### Technical support

**Partial.** All seven stage groups are reachable from the canonical opening (one 40-acre leased field `F-001`, two realism zones `Z-01`/`Z-02`, home-yard well, $100,000 opening cash, seed `1`, ruleset `realism_v1`, 365 days / 1,460 ticks). Orientation, information purchase, ground truth, imagery/VRI, targeted intervention and experiments all dispatch to real handlers. The weaknesses are effectiveness and observability, not reachability: the trial decision cannot fire, the trial settlement seam is write-only, VRI trusts caller multipliers, and information fidelity is only weakly connected to settlement.

### Economic result

**Not demonstrated.** No source-only evidence shows that spending on sensors, subscriptions, imagery, trials, scouting or interventions increases yield or profit enough to pay for itself. None of the 120 committed counterfactual lenses is an information/sensor lens (the v6 persona set declares one `v6-paid-weather-service-farmer` lane, but the committed reference artifact holds only the 120 non-v6 entries), and `get_value_of_information` is descriptive only. The committed reference artifact `docs/reference/scripted-year-baseline.json` (dated 2025-11-30, `ruleset: standard`, before the current single-mode source) records three attempts with `profitable: false` and profit −23,045,970 / −27,508,202 / −16,597,981 cents with `harvestedCropLots: 0`. That artifact is dated evidence, not proof of today's behavior, but it is the only committed 365-day economic anchor and it does not show a working harvest-revenue loop.

## Persona record

| Item | Value |
| --- | --- |
| Seed | `1` (canonical fallback seed; no run executed) |
| Ruleset | `realism_v1` (the only ruleset, per `lat.md/architecture.md`) |
| Opening scenario | `standard` canonical opening (no variant) |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Persona scope | scouting, soil tests, variable rate, imagery, strip trials, sensors/subscriptions, targeted pest control; no livestock, bees, processing or land expansion |

No fixed-seed dispatcher probe was authorized, so this record documents the intended persona configuration only; it is not a runtime observation.

## Stage verdicts

| # | Stage | Technical verdict | Document |
| --- | --- | --- | --- |
| 1 | Orientation | Fully functional | [01-orientation.md](01-orientation.md) |
| 2 | Invest in information | Partially functional | [02-invest-in-information.md](02-invest-in-information.md) |
| 3 | Ground truth | Partially functional | [03-ground-truth.md](03-ground-truth.md) |
| 4 | Imagery and prescriptions | Partially functional | [04-imagery-and-prescriptions.md](04-imagery-and-prescriptions.md) |
| 5 | Targeted intervention | Partially functional | [05-targeted-intervention.md](05-targeted-intervention.md) |
| 6 | Experiments | Partially functional | [06-experiments.md](06-experiments.md) |
| 7 | Sale and profit | Not demonstrated (mechanics present, economics unevidenced) | [07-sale-and-profit.md](07-sale-and-profit.md) |

## Findings summary

Full detail with fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Id | Summary |
| --- | --- | --- |
| High | PAF-01 | VRI caller multipliers up to 1.5 over-apply water without metered cost (prior PA-03) |
| High | PAF-02 | Strip-trial variety decision needs 3+ seasons; unreachable in a 365-day horizon (prior F08-01) |
| Medium | PAF-03 | Pending precision-grid prescriptions readable via `get_fields` before lab results |
| Medium | PAF-04 | Settled public strip-trial seam has no tool or observation reader |
| Medium | PAF-05 | Wildlife status/install recommendations derive from hidden pressure after sightings go stale |
| Medium | PAF-06 | `scout_field` persists exact un-noised pressure into field scouting history |
| Medium | PAF-07 | Information fidelity spending has no committed profitability evidence (prior F08-02 half) |
| Medium | PAF-08 | Moisture sensor-kind list differs between free walk and paid visit |
| Medium | PAF-09 | `run_strip_trial` prices whole-field acres regardless of `stripAcres` |
| Medium | PAF-15 | Catalog-only varieties get a hash-based strip-trial response |
| Low | PAF-10 | `buy_sensor` reports a field id for farm-wide devices |
| Low | PAF-11 | `soil_test` writes cash by subtraction instead of ledger-derived balance |
| Low | PAF-12 | `scout_wildlife` ignores sensor/subscription fidelity |
| Low | PAF-13 | `get_strip_trials` is a renamed duplicate of `get_trial_results` |
| Low | PAF-14 | `get_advice` advertises staged delivery that only market topics and `paid_weather_service` actually stage |

## Files

- `README.md` — this index.
- `01-orientation.md` … `07-sale-and-profit.md` — one document per section-3 stage, each with an evidence matrix and the full trace.
- `findings-and-fixes.md` — ranked findings, exact fixes, positive/negative regression scenarios.
- `verification.md` — how each material claim was checked, what could not be checked, and the archive status.
