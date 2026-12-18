# Audit index — The label-compliant applicator farmer

**Verdict: Partially functional.** The label gate is live end-to-end (booking → activation → scheduler completion → settlement → observation), but its published policy, its legal-context provenance, and its drift-direction arithmetic do not agree with each other. **Technical support: partial. Economic viability: not verifiable** (source-only audit; no authorized fixed-seed 365-day persona run).

Evidence basis used throughout: **seed not drawn** (source-only audit; the fixed-seed public-dispatcher probe is skipped per operator instruction — **runtime behavior was not re-probed**) · **rulesetId: `realism_v1`** (single mode) · **opening scenario: `standard`** · **horizon: 365 days / 1,460 ticks**. Every material claim is tagged **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No `bun test`, no check chain, no live model provider, no source/test/catalog/config/`lat.md/` modification.

## Stage documents

| Stage | Document | Gate result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partial — label table and field facts readable, but `labelGateInputs.strict: true` contradicts the published `sprayLabelPolicy.mode: 'standard'` on the same observation surface. |
| 2. Label table | [02-label-table.md](02-label-table.md) | Partial — all five catalog SKUs have coherent engine labels; L/ac numbers are published into `lb` fields without conversion. |
| 3. Gate checks | [03-gate-checks.md](03-gate-checks.md) | Partial — checker is pure and live, but the gate defaults to strict while the advertised default is standard/priced. |
| 4. Zone blocks | [04-zone-blocks.md](04-zone-blocks.md) | Partial — whole-field/zoned parity exists, but caller timing/buffer fallbacks have no engine floor (still-open L-02). |
| 5. Rejection taxonomy | [05-rejection-taxonomy.md](05-rejection-taxonomy.md) | Partial — current blocking reasons are a superset of {PHI, REI, PLANT_BACK, BUFFER}; `STAGE_WINDOW` has no path. |
| 6. Consequences | [06-consequences.md](06-consequences.md) | Partial — REI, drift, resistance, efficacy and ledger settle, but drift direction is opposite the label gate and owner-operated overrides lose the illness consequence. |
| 7. Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Not verifiable — no authorized persona run; committed reference seeds are unprofitable and are not persona evidence. |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — what was and was not verified, evidence-class ledger, and explicit non-claims.

## Severity counts

| Severity | Count | IDs |
| --- | --- | --- |
| Critical | 0 | — |
| High | 4 | LAB-01, LAB-02, LAB-03, LAB-04 |
| Medium | 3 | LAB-05, LAB-06, LAB-07 |
| Low | 2 | LAB-08, LAB-09 |

## Top findings (short form)

1. **LAB-01 (High, still-open L-02)** — `sprayLegalContextWithBuffer` accepts caller `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM` as fallbacks where no state stamp exists, and `checkZoneSprayBlocks` lets caller `bufferM*` *replace* the label buffer; no engine floor.
2. **LAB-02 (High)** — `strictLabelPolicy()` returns `true` with nothing configured, while `sprayLabelPolicy()` (published by `get_field_status` and `scout_field`) and the `spray_field` description advertise standard/priced behavior; `strict: false` cannot restore it, so the advertised priced pollinator/rate path is unreachable. The L-01 config-reading fix itself is confirmed resolved and is not re-reported.
3. **LAB-03 (High)** — the label drift gate treats `windDirectionDeg` as the direction wind comes *from* (`+180` downwind), while settlement deposition and neighbour complaints treat it as travel direction; the neighbour the gate protects is not the neighbour charged with standing/efficacy loss.
4. **LAB-04 (High)** — `get_drift_risk` publishes a PROCEED/HOLD verdict from buffer-mitigated risk, while the hard-blocking `spray_field` gate computes risk with no buffer, so the advisory can disagree with the refusal.
