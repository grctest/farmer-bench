# Metered-export-outage-lien farmer — agent-readiness v6 audit (first run against current source)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** mostly complete; only cosmetic outage-cause validation remains (M104-01). **Still open:** M104-01 Low. **Resolved since prior audit:** M104-02, M104-03 (both newly resolved); cross-lens lien/guard fixes.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** All five stages are source-supported: metered export ignores caller price/quantity and shares one lien-gated settlement across the canonical tool and alias; the seeded `power_outage` event cuts grid power and auto-opens an incident; a real generator carry burns fuel on outage nights and gates critical chores; lien release requires a posted payoff. Three localized Low gaps remain (verbatim outage cause, a latent asset gate, and array-length notice ids). **Technical support:** near-complete — 3 Low open. **Economic viability:** **Not verifiable** — no authorized fixed-seed run; no claim that export revenue survives the outage profitably.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). No prior folder existed for this persona; this is a first audit, so there are no inherited findings to status.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings and traces). **committed-artifact** = `lat.md`/CHANGELOG/catalogs (dated). **runtime-probed** = none. **historical** = not applicable (no prior folder).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Meter truth | State-derived meter/tariff, caller args ignored, one settlement | source-verified | none |
| 2. Outage | Seeded multi-day outage cuts grid, opens incident, actionable notice | source-verified | M104-01 |
| 3. Critical load | Real Night generator carry, fuel burn, chore gating | source-verified | M104-02 |
| 4. Lien gate | Both tool names share one lien guard with release enabling tool | source-verified | M104-03 |
| 5. Release and basis | Payoff-gated release, one cash posting, asset valued once in NAV | source-verified | none |

## Open findings

- **M104-01 (Low)** — `reportGridOutage` persists caller/event `cause` verbatim with no catalog validation.
- **M104-02 (Low)** — `generatorUsable` requires a live `generator_auto_transfer` asset when `automationAssets` exists; a fuelled power seam without that asset cannot carry load (latent; normal purchase installs both).
- **M104-03 (Low)** — pledge/lien notice ids derive from `applications.length`, so a release and re-pledge on the same day reuse an id.

Full traces: `stage-1-meter-truth.md` … `stage-5-release-and-basis.md`, `findings-and-fixes.md`, `verification.md`.