# Compost — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Duplicated price authority (Medium).

**Entity under audit.** One amendment input and the state it changes; crops/soil/weather/labour are in scope only where an application directly depends on them.

**Re-run basis.** Every claim below was re-derived from current `src/` on this re-run (2026-11-28). Prior audit content was treated as unverified and rewritten; no `bun test`, check chain, dispatcher probe or live model provider was run.

## Bottom line

- **Overall: Partially functional.** The application loop (`apply_soil_amendment` → `applySoilAmendment` → dated field record → Night agronomy/soil-N flux → ledger → status/alerts → invariants) is source-live and effective. The catalog-price authority, purchase→inventory consumption and timing-window premises from the prompt are not implemented as described.
- **Technical support: partially source-supported.** Record → Night effect → settlement → observation → invariants all have live callers; price authority and inventory consumption do not.
- **Economic results: not verifiable (source-only).** No counterfactual or fixed-seed dispatcher run was probed; one seed cannot establish entity profitability.

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, opening canonical scenario, horizon 365 days / one crop year; a second season is compared analytically only. No claim that seed 1 profitability proves the entity. Labels: **source-verified** (current `src/`), **committed-artifact** (dated reference only, never proof of current behavior), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success is claimed.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | engine profile + catalog SKU; duplicated price authority |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct cash debit; no inventory-consuming application path |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | uptake 1.04, water +0.08, N 18 kg/ha reach persisted state |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stacking penalty + expiry only; no window gate |
| 5 Enterprise effect | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live yield/water/N paths in Night agronomy |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status tool + wired expiry/over-application alerts |
| 7 Failure and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific, non-destructive reject codes |
| 8 Profit and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | multi-year record; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes, regression pairs, resolved items.
- [verification.md](verification.md) — symbol/live-caller table, evidence classes, explicit non-claims.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Duplicated price authority (Medium).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Medium — Medium — Duplicated price authority (Medium)
- `F-02` — Medium — Medium — Catalog SKU has no inventory-consuming application path (Medium)
- `F-03` — Medium — Medium — No application-window/timing gate (Medium)
- `F-04` — Low — Low — Duplicate N-credit helper (Low)
- `F-06` — Low — Low — Alert enabling-tool name drift (Low)

Resolved since the prior audit:

- `F-05` — **Resolved:** `amendmentEndOrdinal` / `amendmentDurationDays` (`soil-amendments.ts`) preserve long-duration records; `nitrateLeachingKgHa`/`runoffForField` (`soil.ts`) are the current loss authorities

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
