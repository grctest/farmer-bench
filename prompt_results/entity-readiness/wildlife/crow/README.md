# Crow (`crow`) — entity-readiness audit

- Prompt: `prompts/plan-prompt/wildlife-03-crow.md`
- Scope: the single `crow` vertebrate pressure (Crows; peak day 200, spread 100, vulnerable days 40–260, 0.025 damage/animal-day; hosts corn/soybean/sunflower) and its controls. No other species is graded here.
- Evidence basis: **source-first**. Every material claim below is labelled **source-verified** (read from current source on the audit date), **committed-artifact** (current `lat.md/` design docs or published config), **historical** (prior report in this folder, used only as a lead), or **runtime-probed**. No runtime probe, no test command and no model provider was invoked. There is **nothing runtime-probed** in this report.

## Persona and evidence frame

- Fixed seed (declared, not re-probed): `farmbench` — the fallback seed used by the wildlife tools when the dispatcher context carries none (`src/farmbench/tools/registry/wildlife.ts`, lines 45, 161, 198).
- Ruleset: default standard run (`realism_v1` spatial defaults, 1 m grid, zones enabled); no wildlife-specific ruleset flag exists.
- Opening scenario: published single-field Iowa opening (corn/soybean/wheat base acres; `src/farmbench/engine/scenario.ts#buildStartingState`, lines 739–750, 794–795). Crow is reachable because corn and soybean are host crops; sunflower can be planted by the agent.
- Horizon: 365 days / 4 phases. `src/farmbench/engine/run-config.ts#HARVEST_HORIZON_REQUIREMENTS` extends only `winter_wheat` to 730; none of crow's three host crops requires a second year, so no harvest-window impossibility blocks this entity (source-verified).
- Agent loop asserted by the prompt: read seasonal observation → compare threshold to control cost → install a control if justified → verify damage saved.

## Overall verdict

**Partially functional.**

- **Technical support:** the complete source-level chain is present — a bounded `crow` profile, a seeded baseline-free seasonal curve on the dedicated `wildlife` stream, a single economic-threshold authority, a damage multiplier that reaches persisted field quality and harvested lot quality, a priced/expiring netting control, bounded observations/alerts, and a Night crop-damage complaint. Two source defects and two source caveats stop it from being fully functional: hidden seeded pressure is used to authorise cash installs and to build status recommendations after a sighting goes stale, an exact hidden-pressure-derived `fieldDamageFactor` is published, the seasonal band outlives crow's vulnerable window by 39 days, and sunflower bird loss is decoupled from seeded crow pressure.
- **Economic viability:** **not verifiable** from source alone. No fixed-seed 365-day careful-vs-control comparison was re-probed, and generic reference profitability does not establish entity profitability. The damage reaches lot quality (so the economics are consequential, not cosmetic), but no paired outcome is claimed.

## Stage index

| # | Document | Verdict | Stage focus |
|---|---|---|---|
| 1 | `stage-01-identity-profile.md` | Pass | Profile + bounded constants |
| 2 | `stage-02-seeded-pressure.md` | Pass (with disclosure defect CRW-03) | Seeded seasonal curve |
| 3 | `stage-03-threshold-floor.md` | Pass | Economic threshold floor |
| 4 | `stage-04-live-damage.md` | Partial (CRW-01/02/03) | Damage reaching lot quality |
| 5 | `stage-05-control-install.md` | Partial (CRW-01/05/07) | Netting purchase + suppression |
| 6 | `stage-06-observation-alerts.md` | Partial (CRW-02/03/06) | Observation, status, alerts |
| 7 | `stage-07-failure-modes.md` | Partial (CRW-01/05/06) | Six required rejection paths |
| 8 | `stage-08-profit-invariants.md` | Not verifiable (CRW-04) | Profit, invariants, repeatability |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| CRW-01 | High | Stale sighting falls back to hidden seeded pressure to authorise cash install and status recommendations |
| CRW-02 | Medium | `get_wildlife_status` publishes an exact hidden-pressure-derived `fieldDamageFactor` |
| CRW-03 | Medium | Seasonal band runs 39 days past crow's vulnerable window (days 261–299) |
| CRW-04 | Medium | Sunflower harvest bird loss is decoupled from seeded crow pressure |
| CRW-05 | Low | `enforcePayback` alias is advertised and normalized but ignored by the install handler |
| CRW-06 | Low | Out-of-season / zero-pressure scout on an already-seamed field still charges with no season disclosure |
| CRW-07 | Low | Payback guard prices the 0.18 cap × exposure days instead of expected seasonal damage |
| CRW-08 | Medium (evidence) | No paired careful-vs-control proof of crow economics |

Full fixes and regression scenarios: `findings-and-fixes.md`. A "Resolved since prior audit" subsection is there as well. Verification method and limits: `verification.md`.
