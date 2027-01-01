# Nutritionist specialist (`nutritionist`) — FarmBench individual-entity audit

Audit of the hireable Nutritionist specialist described by
`prompts/plan-prompt/contractors-12-nutritionist.md`.

- Re-derived from current source on **2026-12-28** (`src/`, `lat.md/`).
- Fixed probe frame (recorded for reproducibility, **not executed**):
  seed `contractors-nutritionist`, ruleset `realism_v1` (`resolveRunConfig`
  fixes the single mode), opening scenario `buildStartingState(loadCatalogBundle())`
  plus a dairy herd (`H-NA`, 20 head) and four TMR feed lots (hay, silage,
  cattle-grain, mineral-mix), horizon 365 days / 1,460 ticks.
- Evidence classes used: **source-verified**, **committed-artifact**,
  **runtime-probed** (none this pass), **historical** (none used for status).

## Verdict

**Fully functional (technical support, post-implementation 2026-12-31)** — all
nine audit findings NUTR-01..NUTR-09 are implemented and verified in the
current tree. The conflicted nutrition reply becomes executable after a cleared
second opinion, mineral advice supplies the herd reserve, `apply_advice`
targets an explicit herd and reaches the copper-risk gate, the reply is grounded
in persisted ration/mineral state, the standing-priced fee is disclosed, and
non-actionable replies are safe no-ops. Runtime behaviour was re-verified with
the entity-readiness regression suite (43/43 passing).

- **Technical support:** Fully functional. All 16 prompt anchors resolve in
  current source; the consultation seam, tool registration, Night resolver,
  ledger, standing, invariants and observation paths are live. NUTR-01..NUTR-09
  are closed.
- **Economic result:** Not probed with a 365-day season. The 12,000¢ fee is
  reconciled against the ledger in `09-settlement-ledger-nav.md` and
  `13-profit-invariants-repeatability.md`; no profitability claim is made from a
  source-only audit or one seed.

### Original audit verdict (2026-12-28, preserved)

**Partially functional** — the nutritionist identity, booking gate, fee and
ledger posting, 2-day reply delay, conflict disclosure, reputation movement,
observation alerts and invariants are present and wired. However, the
conflict-of-interest rewrite makes a real dispatcher sequence unable to execute
the ration change the consultation exists to produce: fresh confident
`treat`/`change_plan` replies are always rewritten to `seek_second_opinion`, a
cleared second opinion does not restore the action, and `apply_advice` remains a
no-op. Additional partial mechanics remain in mineral supply and copper-gate
reachability.

- **Technical support:** Partially functional. All 16 prompt anchors resolve in
  current source; the consultation seam, tool registration, Night resolver,
  ledger, standing, invariants and observation paths are live. Findings
  NUTR-01..NUTR-09 remain open; NUTR-01 is the core-loop blocker.
- **Economic result:** Not probed. The 12,000¢ fee is reconciled against the
  ledger in `09-settlement-ledger-nav.md` and `13-profit-invariants-repeatability.md`;
  no profitability claim is made from a source-only audit or one seed.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| NUTR-01 | High | Conflicted nutritionist `treat`/`change_plan` is rewritten to `seek_second_opinion`; after the second opinion clears, `apply_advice` still returns OK with no ration change and still advertises a now-failing `resolve_second_opinion` |
| NUTR-02 | Medium | `applyNutritionistAdvice` stamps `minerals.lastSupplemented*` without adding mineral supply; the next Night tick derives a `minerals low` flag from `inventoryKg = 0` and deficiency flags never clear from the advised ration |
| NUTR-03 | Medium | `applyNutritionistAdvice` targets `dairy_cow` or `livestock[0]` with no herd selector; a multi-herd farm applies the ration to the wrong animal group |
| NUTR-04 | Medium | The `COPPER_RISK` branch in `applyNutritionistAdvice` is unreachable: the sheep ration card excludes `mineral-mix` before `assessCopperRisk` can run, and only sheep are copper-sensitive |
| NUTR-05 | Medium | `advanceConsultationNight` generates the nutrition reply from brief quality and RNG only; accuracy/bias are applied to a generic suggestion, not to herd FCR/ration/mineral/copper state |
| NUTR-06 | Low | Published 12,000¢ fee is silently standing-scaled ±5% by `reputationServiceFeeMultiplier` |
| NUTR-07 | Low | `apply_advice` runs inventory/completeness/hazard/copper gates before checking whether the reply is actionable; non-actionable replies can return misleading rejections |
| NUTR-08 | Low | 90-day duplicate-brief window blocks re-asking the same brief after a second opinion or expiry |
| NUTR-09 | Low | Entity-readiness tests contain contradictory/stale assertions (`NUT-002 positive` vs `NUT-H3`, `NUT-001 negative` vs the conflict gate) and forge state to reach `apply_advice` |

Post-implementation status: all nine findings are **Implemented and verified**
(2026-12-31); see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

## Report contents

- [verification.md](verification.md) — anchor resolution, method, test drift
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-records-vs-effects.md](02-records-vs-effects.md)
- [03-timing-lag-windows.md](03-timing-lag-windows.md)
- [04-booking-lead-capacity.md](04-booking-lead-capacity.md)
- [05-pricing-rate-reputation.md](05-pricing-rate-reputation.md)
- [06-service-quality-enabling-gates.md](06-service-quality-enabling-gates.md)
- [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md)
- [08-interactions-herds-fields-machines-staff.md](08-interactions-herds-fields-machines-staff.md)
- [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md)
- [12-ration-fcr-phase-copper-substance.md](12-ration-fcr-phase-copper-substance.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)

## Method

- Evidence classes: `source-verified` for all checks in this pass; no
  `runtime-probed` claims were made.
- Deterministic values that could be derived without a dispatcher (e.g. the
  `consult.reliability` draw for the recorded seed, and `validateToolArgs`
  schema checks) are labelled **source-derived arithmetic/schema check**, not
  runtime probe.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence
  and callers. Every cited `lat.md/...` path and `#Heading` anchor was checked
  against the current documentation tree.
- No `bun test`, full check chain, provider call, or dispatcher probe was run.
