# Tile drainage system (`DEFAULT_TILE_SYSTEM`) — agentic-readiness audit
## Renewal verdict (current source, 2026-11-30)

**Overall: Partially functional.** Core gap: TD-03 — Medium: a missing or expired right at irrigation completion silently no-ops; TD-05 — Low: the projected advisory alias `yield.ts#waterStressFactor` and `timing-curves.ts#lodgi; TD-06 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispa

Renewed 2026-11-30 by direct `src/farmbench/` reads only; no runtime provider, dispatcher probe, `bun test` or full suite was run. The stage index below is unchanged.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — installation, drainage physics, decay, blowout, repair, Night maintenance and settlement all have live state writers; the residual gaps are divergent observation slopes, an inert setback gate, a silent expired-right no-op and stale prompt prose |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin |

Method: read-only, source-first. Non-test `lat.md/*.md`, root `README.md`/`CHANGELOG.md` and `CHANGELOG.md` established intent; every finding was then re-derived from current `src/` **at HEAD `b170effb`** before consulting any prior report. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

One per-field grid: 15 m spacing / 1.1 m depth / 12 mm/day coefficient / 95,000¢ per acre. Installation validation, daily soil-water drainage, waterlogging and trafficability relief, condition decay, blowout and blocked-outlet penalties, 8% repair, annual maintenance and Night effects are all in scope.

## Persona (recorded, not executed)

- **Seed:** 3 (published whole-farm `committed-artifact`); **not re-probed**.
- **Ruleset:** `standard`; **opening scenario:** canonical standard farm; **horizon:** 365 days across the four-phase clock (`engine/tick.ts`, `engine/clock.ts`).
- **Posture:** source-first, read-only. Runtime behavior is explicitly **not re-probed** — no operator authorization.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Direct read of current `src/` or catalog at HEAD `b170effb`; caller sweeps used to confirm liveness. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, root docs or git history; evidence of a past state, not proof of today's runtime. |
| `runtime-probed` | Fixed-seed public-dispatcher execution. **None in this audit.** |
| `historical` | Prior-report claim retained for finding-ID traceability only. |

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 3 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| TD-01 | Medium | `get_drainage_status`/`get_drainage_risk` hardcode slope and omit outlet state, so published blowout probability diverges from the settlement roll |
| TD-02 | Medium | `fieldWaterSetbackCheck` is live at order and settlement but its three distance inputs have no opening-state producer |
| TD-03 | Medium | A missing/expired water right at irrigation completion silently no-ops with no notice or enabling tool |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-identity-field-state.md](stage-01-identity-field-state.md) | Identity and field state | PASS — catalog-derived, validated, exposed |
| [stage-02-installation-validation.md](stage-02-installation-validation.md) | Installation and validation | PASS — priced once, duplicate refused |
| [stage-03-drainage-feasibility-soil-water-gates.md](stage-03-drainage-feasibility-soil-water-gates.md) | Drainage feasibility gates | PASS — coefficient and soil-temp gates live |
| [stage-04-waterlogging-trafficability.md](stage-04-waterlogging-trafficability.md) | Waterlogging and trafficability | PASS — persisted soil water and trafficability change |
| [stage-05-condition-maintenance-decay.md](stage-05-condition-maintenance-decay.md) | Condition, maintenance and decay | PASS — Night caller posts maintenance once |
| [stage-06-yield-effect-uniformity.md](stage-06-yield-effect-uniformity.md) | Yield effect and uniformity | PASS with advisory duplicates confirmed |
| [stage-07-blowout-repair-waterway.md](stage-07-blowout-repair-waterway.md) | Blowout, repair and waterway | PASS with observation slope drift (TD-01) |
| [stage-08-setbacks-environmental.md](stage-08-setbacks-environmental.md) | Setbacks and environmental gates | FAIL on the data-producer gate (TD-02) |
| [stage-09-drainage-interaction.md](stage-09-drainage-interaction.md) | Drainage interaction | PASS — blowout/blocked outlet compound |
| [stage-10-observation-alerts.md](stage-10-observation-alerts.md) | Observation and alerts | PASS with two observation gaps (TD-01, TD-03) |
| [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) | Ledger, NAV and settlement | PASS with one silent no-op (TD-03) |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Profit, invariants and repeatability | NOT VERIFIABLE |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes, positive/negative regressions and now-fixed items.
- [verification.md](verification.md) — docs read, source reads, trace chain, caller sweeps, evidence classes and what was not probed.

Pack: `entity-readiness/water/tile-drainage-system`. Re-audited 2026-11-28 against HEAD `b170effb`.
