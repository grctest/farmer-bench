# Farm weather station (`farm_weather_station`) — individual-entity readiness audit

- Prompt: `prompts/plan-prompt/sensor-02-farm-weather-station.md`
- Scope: one catalog row — the installed `farm_weather_station` sensor — and the systems that make it a purchased, farm-wide station whose published accuracy feeds an honest error band and a real decision.
- Overall verdict: **Fully functional** (technical support). Economic viability is **not verified** — no runtime or 365-day dispatcher run was re-probed.
- Separate results:
  - Technical support: **fully supported** by current source; every applicable gate passes in source, structurally and durably.
  - Economic result: **not established** by a run. The purchase is a single priced cash expense (65,000c, 4 owner-hours) with a catalog residual of 65,000c and a 3,650-day life; the price/NAV arithmetic is source-verified, but profitability and a full-year path were not re-probed.

## Evidence frame (persona)

| Item | Chosen value | Rationale |
|---|---|---|
| Seed | `'3'` | Published lens fallback seed; chosen so the audit does not assume seed 1 (or generic reference) profitability. All published reference attempts are `profitable: false` (`scoring.md#NAV and counterfactual evidence`), so no profitability claim is imported. |
| Ruleset | `standard` | Catalog/registry comparability baseline; optional seams absent. |
| Opening scenario | shipped default starting farm (40-acre starting lease, standard opening) | The entity must work from the opening state without a special setup. |
| Horizon | 365 days / 4 phases / 1,460 ticks | Canonical FarmBench run. |
| Runtime probe | **Not re-probed** | No fixed-seed dispatcher probe was authorized in this run. Findings are source-derived only; no dispatcher path is claimed to succeed. |

## Evidence labels

- **source-verified** — derived from current source/docs in this session (all current claims below).
- **committed-artifact** — a checked-in artifact (catalog/reference JSON); cited only as dated evidence, not proof of today's runtime.
- **runtime-probed** — none in this audit.
- **historical** — prior-audit text in the target folder, used only as a lead.

## Deliverables

| Document | Contents |
|---|---|
| [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md) | Catalog row, `get_sensors`/`buy_sensor`, id/price trust boundary |
| [stage-2-farm-wide-binding.md](stage-2-farm-wide-binding.md) | `createInstalledSensor`, farm-wide scope, unique id, duplicate guard |
| [stage-3-honest-error-band.md](stage-3-honest-error-band.md) | `publishedSensorNoiseMultiplier` / `weatherSensorMultiplier`, residual |
| [stage-4-decision-reach.md](stage-4-decision-reach.md) | `sensorKindsForFocus`, forecast/advice/imagery/irrigation decision paths |
| [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md) | Cash posting, persistence, NAV, enabling tool, recurrence |
| [stages.md](stages.md) | Stage-at-a-glance matrix |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, severity, fixes, regression scenarios, resolved-since-prior-audit |
| [verification.md](verification.md) | Method, source files, labels, limits |

## Findings summary

No open findings in current source. Prior-audit open items (the F-01 drift issue, the field-id demotion caveat, and the unregistered `recalibrate_sensor` caveat) are **resolved in current source** — see [findings-and-fixes.md#Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit). Residual design notes that are not defects are recorded in [verification.md#Residual design notes (not findings)](verification.md#residual-design-notes-not-findings).
