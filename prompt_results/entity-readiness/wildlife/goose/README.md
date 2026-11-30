# Goose pressure — individual-entity audit index (renewed 2026-11-30)

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the goose pressure/damage/control loop is live and settled; the residual gaps are stale prompt claims (pressure formula, damage cap, active-days window, cap provenance) |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized |

Method: read-only, source-first at **HEAD `b170effb`** (prior pack: `b22a8a34`). Intent from `lat.md/precision-agronomy.md#Vertebrate pests`, `crops.md`, `weather.md`, `enterprise-economics.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md` and root docs. No `bun test`, check chain, dispatcher probe or model provider.

## Entity under audit

`goose` vertebrate pressure: peak day 120, spread 90, vulnerable days 0–150 in source (prompt claims 0–45), 0.03 damage/animal-day.

## Persona (recorded, not executed)

Seed 3 (`committed-artifact`), ruleset `standard`, canonical opening scenario, 365-day horizon; runtime **not re-probed**.

## Evidence labels

`source-verified` = direct read at HEAD `b170effb` + caller sweeps; `committed-artifact` = dated prose/JSON; `runtime-probed` = none; `historical` = prior traceability only.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 1 | 2 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WLD-goose-02 | High | Prompt pressure formula stale; source is a stream-addressed triangular draw with no 0.25 baseline |
| WLD-goose-01 | Medium | Damage cap 0.18 in source, not 0.4 |
| WLD-goose-07 | Low | Prompt active-days 0–45 vs source 0–150 |

## Stage documents

stages 1–8: [identity-profile](stage-01-identity-profile.md), [seeded-seasonal-pressure](stage-02-seeded-seasonal-pressure.md), [economic-threshold-floor](stage-03-economic-threshold-floor.md), [live-damage-path](stage-04-live-damage-path.md), [control-installation](stage-05-control-installation.md), [observation-alerts](stage-06-observation-alerts.md), [failure-recovery](stage-07-failure-recovery.md), [profit-invariants-repeatability](stage-08-profit-invariants-repeatability.md).

## Supporting documents

[findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). Re-audited 2026-11-28 at HEAD `b170effb`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Medium — OPEN — stale damage cap.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `WLD-goose-01` — Medium — Medium — Medium — OPEN — stale damage cap
- `WLD-goose-02` — High — High — High — OPEN — stale seasonal-pressure formula
- `WLD-goose-05` — Verdict-level — Verdict-level — Verdict-level — economic viability not verifiable
- `WLD-goose-06` — Low — Low — Low — OPEN — observation caps are module constants
- `WLD-goose-07` — Low — Low — Low — OPEN — prompt active-days window stale

Resolved since the prior audit:

- WLD-*-09 / WLD-*-05 (schema / payback enforcement) — **Re-verified fixed:** `install_wildlife_control` declares `advisoryOnly` (`tools/registry/wildlife.ts:111-117`) and passes `requireEconomicPayback: input["advisoryOnly"] !== true` (`:130`), so payback is enforced by default
- WLD-*-03 / WLD-*-04 (threshold / acre scaling) — **Re-verified fixed:** `economicThresholdForSpecies` (`wildlife.ts:310`) is the single authority; `wildlifeTreatmentDecision` (`:333`) reports acre-scaled `preventableLossCents`/`netBenefitCents`
- WLD-*-08 (all-zero scout) — **Re-verified fixed:** `recordWildlifeObservation` (`wildlife.ts:701`) returns unchanged state for an unseamed field with all-zero values

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
