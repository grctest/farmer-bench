# Audit index — `pollinator_friendly` certification (Pollinator Friendly)

**Verdict: Not functional in a 365-day run.** The mechanics (tool exposure, enrolment, record filing, seeded audit, sale-time premium gating) are source-verified and live, but the catalog gives `pollinator_friendly` a **2-year transition**, so `certificationStatus` reaches `certified` only on day ~731. No single-season run can enrol, keep records and claim the 6% habitat premium. The premium path is correctly gated on `certificationRecordsComplete`; it simply never fires for this entity. **Technical support:** partially present (all stages exposed and wired). **Economic:** not viable in-horizon — fee can be charged only with `confirm:true`; no premium can be paid.

**Audit frame used for every document here:** fixed seed `farmbench`, ruleset `standard`, catalog opening state (four-phase, 365-day horizon, yearIndex 0). Source-only audit: no dispatcher probe, no `bun test`, no full check chain, no live model provider. Evidence classes: **source-verified** (current `src/`), **committed-artifact** (dated `lat.md/`/catalog text), **runtime-probed** (none), **historical** (prior report/CHANGELOG text). Source arithmetic proves an impossibility; it does not prove a runtime success.

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Identity and catalog | `stage-01-identity-catalog.md` | Partially functional |
| 2. Enrolment and eligibility | `stage-02-enrolment-eligibility.md` | Partially functional |
| 3. Record and practice duties | `stage-03-record-practice-duties.md` | Partially functional |
| 4. Sale or payment resolution | `stage-04-sale-resolution.md` | Partially functional (gated but unreachable) |
| 5. Live path versus advisory | `stage-05-live-path-advisory.md` | Partially functional |
| 6. Observation and alerts | `stage-06-observation-alerts.md` | Partially functional |
| 7. Failure modes and recovery | `stage-07-failure-recovery.md` | Partially functional |
| 8. Profit, invariants, repeatability | `stage-08-profit-invariants-repeatability.md` | Not functional |

Ranked findings and exact fixes: `findings-and-fixes.md`. Method, reads and non-probes: `verification.md`.

Top findings: **PF-01 (Critical)** 2-year transition makes the entity unreachable; **PF-02 (High)** enrolment "habitat" gate is a crop-presence check, not a habitat/spray-record check; **PF-03 (Medium)** filed evidence is day-agnostic and the habitat/spray-record duty is not modelled.

No source, test, catalog, config or `lat.md/` file was modified during this audit.
