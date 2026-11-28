# Standstill duration — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Disease and health):** `orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must hold through the full window.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Authoritative 30 days | engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS :48, #standstillDaysFor :78-81, #orderStandstill :223-266 | source-verified | caller `standstillDays` ignored for reportable pathogens |
| 70-day calibrated note | lat.md/livestock-systems.md#Disease and health | source-verified | docs mention a 70-day calibrated window for HPAI; implementation uses the 30-day constant |

## Observed state / rejection / score trace

- **Observed:** State-owned duration is enforced; the documented 70-day calibrated figure is not the enforced value in current source.
- **Rejection code:** Standstill blocks movement/sale while active.
- **Score effect:** No caller can shorten the standstill.

## Assessment

**Guarded** for authority; a doc/implementation numeric discrepancy is noted for maintainers.

## Cross-references

`lat.md/livestock-systems.md#Disease and health`; `lat.md/compliance-trade.md#Food safety`.
