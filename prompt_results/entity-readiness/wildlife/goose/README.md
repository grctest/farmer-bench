# Goose (`goose`) — individual-entity readiness audit

- Prompt: `prompts/plan-prompt/wildlife-02-goose.md`
- Entity: `goose` vertebrate pressure — Geese, peak day 120, spread 90, vulnerable days 0–150, 0.03 damage/animal-day, hosts corn/soybean/wheat.
- Method: source-first. Every material claim below is **source-verified** against current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md`. The prior report in this folder was read only as a **historical** lead; it establishes no current status.
- **No runtime probe was performed** (fixed-seed dispatcher probe skipped per operator instruction; no tests, no check chain, no model provider). Nothing here is **runtime-probed**. Committed artifacts are treated as dated **committed-artifact** evidence only.

## Fixed audit persona (for any evidence used; not executed)

| Item | Value |
|---|---|
| Seed | `farmbench-audit-goose-1` (fixed seed chosen for this audit; no runtime draw made) |
| Ruleset | Benchmark standard ruleset — realism_v1 spatial defaults (1 m raster, 1–6 zones, grid on), seed-isolated `wildlife` RNG stream |
| Opening scenario | Standard opening farm with a planted goose-host field (corn planted ~day 121) plus a fallow comparison field |
| Horizon | 365 days × 4 phases = 1,460 ticks, terminal state at day 365 |

## Overall verdict

**Partially functional.**

- **Technical support:** the goose seasonal pressure, economic-threshold floor, capped damage path into persisted field quality, controls, observations and alerts are all live and wired at source. Four defects remain: a stale-sighting hidden-pressure leak with an exact published damage factor, a payback guard priced off the 0.18 cap rather than the per-day damage path, and a 59-day seasonal overhang that advertises goose pressure outside its damage window, plus an unverified economics/repeatability proof.
- **Economic viability:** **not verifiable** from source alone. Source arithmetic actually shows the payback guard overstates goose damage avoided by roughly two orders of magnitude (WLD-G2), so a fixed-seed profit/repeat season cannot be claimed successful.

## Severity summary

| Severity | Count | Finding IDs |
|---|---|---|
| Critical | 0 | — |
| High | 3 | WLD-G1, WLD-G2, WLD-G4 |
| Medium | 1 | WLD-G3 |
| Low | 0 | — |

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | pass |
| 2 | `stage-02-seeded-pressure.md` | pass |
| 3 | `stage-03-threshold-floor.md` | pass |
| 4 | `stage-04-live-damage.md` | partial — WLD-G1 |
| 5 | `stage-05-control-install.md` | partial — WLD-G1, WLD-G2 |
| 6 | `stage-06-observation-alerts.md` | partial — WLD-G1, WLD-G4 |
| 7 | `stage-07-failure-modes.md` | pass (guards specific and non-destructive; WLD-G1 gate opacity) |
| 8 | `stage-08-profit-invariants.md` | not verifiable — WLD-G2, WLD-G3 |

## Supporting documents

- `findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — what was checked, what was not, evidence classes and resolved-since-prior-audit items.
