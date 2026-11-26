# Entity readiness audit — biogas digester (`biogas-digester`, energy)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** (build gate, flat once-per-year cash, digestate lot → soil and NAV are real; two rejection codes are unregistered and become harness faults, and the status surface omits the head gate/due day). Economic viability: **cash-negative in year one** by source-derived arithmetic; no runtime season was probed.

## Persona and evidence basis

Adopted persona: 100+ head herd builds one digester and applies digestate. Fixed seed: published run seed (no dispatcher probe executed). Ruleset: `standard`. Opening scenario: canonical opening has a 60-head layer herd, so `buy_livestock` is a prerequisite; opening cash 10,000,000¢ covers the 2,000,000¢ capital. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Stage 01 — Identity and profile](stage-01-identity-profile.md)
2. [Stage 02 — Build and head-count gate](stage-02-build-head-gate.md)
3. [Stage 03 — Flat revenue and settlement](stage-03-flat-revenue-settlement.md)
4. [Stage 04 — Digestate byproduct](stage-04-digestate-byproduct.md)
5. [Stage 05 — NAV and decommission](stage-05-nav-decommission.md)
6. [Stage 06 — Observation and alerts](stage-06-observation-alerts.md)
7. [Stage 07 — Failure modes and recovery](stage-07-failure-modes-recovery.md)
8. [Stage 08 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `build_digester`, `settle_biogas_revenue`, `apply_digestate`, `get_enterprise_status` each once |
| Reachable | Partial | 100-head and power gates handler-side; native schema has no required args |
| Executed | Pass | dispatcher → handler → engine mutation; no work order needed |
| Effective | Pass | flat cash once/year, digestate lot consumed into soil N once |
| Observable and recoverable | Partial | no head gate/due day/lot readout; two unregistered rejection codes (F-05) |
| Settled and durable | Partial | balanced postings and year stamp; digester records not invariant-checked (F-10) |
| Repeatable and economical | Partial | state persists; −1,000,000¢ first-year cash, NAV +200,000¢ |

## Top findings

- **F-05 [High]** `apply_digestate` returns `NO_DIGESTATE_INPUT` / `ALREADY_APPLIED`, absent from `tool-codes.ts` → `HARNESS_ERROR`.
- **F-09 [Medium]** `get_enterprise_status` does not publish `DIGESTER_MIN_HEAD`, condition, settlement due day or digestate lot.
- **F-10 [Low]** `assertDiversifiedState` validates energy sites but not digester records.

The digester is **not** a converted field: `buildDigester` appends a structure and a `digesters` record; it never writes `field.energyUse`. `applyDigestate` explicitly refuses energy-site fields.
