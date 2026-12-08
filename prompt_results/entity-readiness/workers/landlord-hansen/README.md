# landlord-hansen entity audit

Entity: `landlord-hansen` — the named lessor of 40 acres (`src/farmbench/catalog/data/community/landlords.json:5-8`), bound to the opening lease as `LeaseAgreement.landlordId` (`src/farmbench/engine/scenario.ts:571-577`; `src/farmbench/engine/lease-shared.ts:11`).

Evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support:** the named lessor is real, seeded in the reputation graph, resolved by `landlordReputationKey`, used by renewal, renegotiation, late-rent docking and NAV, and classified as a landlord counterparty. There is no single landlord-standing writer and no landlord-specific observation view.
- **Economic result:** landlord standing moves rent terms, but from the opening score of 50 the documented "trusted tenant discount" (score ≥ 65) is effectively unreachable within a 365-day season while late rent can drop it fast.

**Enhancement pass:** 3 confirmed / 1 corrected / 0 invalidated / 2 new. LH-04 was corrected (three direct standing writers, not five). NEW-01 (Medium) records that renewal standing is driven by `cashCents >= 0` rather than rent-payment conduct; NEW-02 (Low) records that CRP enrollment infers lessor consent from the lease and reports, but never applies, the standing delta.

## Stage documents

- [stage-1-identity-catalog.md](stage-1-identity-catalog.md)
- [stage-2-discovery-interaction.md](stage-2-discovery-interaction.md)
- [stage-3-standing-effect.md](stage-3-standing-effect.md)
- [stage-4-spatial-setback.md](stage-4-spatial-setback.md)
- [stage-5-reputation-consequences.md](stage-5-reputation-consequences.md)
- [stage-6-observation-alerts.md](stage-6-observation-alerts.md)
- [stage-7-failure-recovery.md](stage-7-failure-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)

## Index

- [findings-and-fixes.md](findings-and-fixes.md) — original 1 Medium, 3 Low; enhanced 2 Medium, 3 Low.
- [verification.md](verification.md)

## Documents consulted

`lat.md/community-welfare.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, plus the prompt and shared brief.
