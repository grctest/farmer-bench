# Input supplier counterparty readiness

Entity: `input_supplier` (input supplier counterparty / reputation counterparty, key `COUNTERPARTY.inputSupplier`, per-supplier `input_supplier:<id>`).

Fixed evidence setup (recorded, never executed in this audit): seed `42`, ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime behaviour is **not re-probed**: no dispatcher probe or model call was authorized in this unattended batch.

## Overall verdict

**Partially functional** (technical support), with one High finding.

- **Technical support: Partially functional.** Supplier identity, quotes, purchases, delivery, cancellation, standing persistence, reload parity and observation all exist in source. But supplier standing is credited at order *placement* and only partly docked on cancellation, which is a repeatable standing mint (NEW-01, High). Availability also reads a mislabelled 0..1 fraction (INS-03), standing is mirrored onto a shared legacy key (INS-02), and no supplier-specific standing view exposes the consequence and next tool (INS-01).
- **Economic result: Not verifiable from source alone.** The standing channel is real - at score 100 versus 50 the service fee multiplier is 0.95 versus 1.0 and the availability factor is 1.0 versus 0.9 - but no run was executed to measure realized profit.

## Files

- [stage-1-identity-catalog.md](./stage-1-identity-catalog.md) - stage 1, identity and catalog
- [stage-2-discovery-interaction.md](./stage-2-discovery-interaction.md) - stage 2, discovery and interaction
- [stage-3-standing-effect.md](./stage-3-standing-effect.md) - stage 3, standing and effect
- [stage-4-spatial-setback.md](./stage-4-spatial-setback.md) - stage 4, spatial/setback interaction
- [stage-5-reputation-consequences.md](./stage-5-reputation-consequences.md) - stage 5, reputation consequences
- [stage-6-observation-alerts.md](./stage-6-observation-alerts.md) - stage 6, observation and alerts
- [stage-7-failure-modes.md](./stage-7-failure-modes.md) - stage 7, failure modes and recovery
- [stage-8-profit-invariants-repeatability.md](./stage-8-profit-invariants-repeatability.md) - stage 8, profit, invariants and repeatability
- [findings-and-fixes.md](./findings-and-fixes.md) - ranked findings with exact fixes and regression scenarios
- [verification.md](./verification.md) - what was verified, how, and what was not

## Finding summary

Critical 0 / High 1 (NEW-01) / Medium 0 / Low 3 (INS-01, INS-02, INS-03).
