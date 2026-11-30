# Mycorrhizal inoculant / seed treatment — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Medium — Medium — Duplicated price authority (Medium).

**Entity under audit.** Two biological amendment profiles and the state they change; crops/soil/weather/labour are in scope only where an application directly depends on them.

**Re-run basis.** Every claim was re-derived from current `src/` on this re-run (2026-11-28). No `bun test`, check chain, dispatcher probe or live provider was run.

## Bottom line

- **Overall: Partially functional.** Both profiles are live: `applySoilAmendment` gives uptake 1.12 (120 d) and 1.05 (60 d), the treated-seed lot is credited at planting without a second charge, and factors reach persisted state. Price authority, inventory consumption and window gating remain unimplemented as described.
- **Technical support: partially source-supported.** Record → Night factors → ledger → alerts → invariants have live callers; catalog price and inventory consumption do not.
- **Economic results: not verifiable (source-only).**

## Persona / evidence policy

Fixed seed **1001** (analytical frame), ruleset `standard`, canonical opening, horizon 365 days; the treated-seed path is compared across a planting boundary. Labels: **source-verified**, **committed-artifact** (dated reference only), **runtime-probed** (none — no operator authorization), **historical** (prior reports). No runtime success claimed.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and catalog | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | both profiles + catalog SKUs; duplicated price |
| 2 Purchase and inventory | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) | direct cash debit; prepaid seed-lot path live |
| 3 Application mechanics | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) | 1.12/1.05 uptake reaches persisted state |
| 4 Best and worst use | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) | stacking + expiry only; no window gate |
| 5 Enterprise effect | [stage-05-enterprise-effect.md](stage-05-enterprise-effect.md) | live uptake path; N = 0 by design |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status + alerts; enabling-tool drift |
| 7 Failure and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific non-destructive rejections |
| 8 Profit and repeatability | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) | bounded stacking; economics unverified |

- [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Medium — Medium — Duplicated price authority (Medium).

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — Medium — Medium — Duplicated price authority (Medium)
- `F-02` — Medium — Medium — No inventory-consuming paid application path (Medium)
- `F-03` — Medium — Medium — No application-window/timing gate (Medium)
- `F-04` — Low — Low — Alert enabling-tool name drift (Low)

Resolved since the prior audit:

- `F-05` — **Resolved:** stacking is bounded and `recordPrepaidAmendment` is called once from planting completion; `stageForStandGdd` (`phenology.ts`) and `coverFractionForField` (`soil.ts`) are the current stand/soil authorities

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
