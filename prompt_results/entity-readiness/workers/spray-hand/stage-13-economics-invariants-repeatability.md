# Stage 13 - Economics, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day spray season was run. Technical support and economic viability are separate.

## Technical support

| Seam | Invariant |
|---|---|
| Worker / seam | [[src/farmbench/engine/state/invariants-foundation.ts]] bounds worker fields, cert attempts and the residue/calibration seams.
| Sprayer hygiene | [[src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState]] (1674-1700): caps, unique machine ids, known product modes.
| Compliance | Violations are validated by the compliance invariant from the hub.
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] on Night close and snapshot reads.
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances each posting; wages payable and inventory enter NAV (scoring.ts:1571-1604).
| Durability | Certifications, skill, cooldowns, residue and calibration persist on worker/machine state across the year boundary.

## Source-derived economics (not a run)

- A spray hand costs 6,000 c per exam attempt (up to two certs), wages at the role band, and the chemical/freight costs of the order; the hand's only priced benefit is chore/settlement quality through `workerSkillFactor`.
- The caller-controlled buffer (SPRAY-01) lets an agent skip a required setback at no cost, so a source-only estimate cannot price the hand's compliance value.
- No reference/scripted profit was used; spray-hand profitability is neither confirmed nor refuted.

## Repeatability

Certs, cooldowns, residue and standing persist for a second cycle by construction. Source-verified, not run.
