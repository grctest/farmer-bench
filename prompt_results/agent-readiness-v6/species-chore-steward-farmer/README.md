# Species-chore steward farmer — audit (76)

Overall verdict: **Partially functional** (source-only audit; runtime not re-probed).

- Technical support: **Partially supported** — registration, paid chores, egg lots, care stamps, Night litter/brooder/floor-egg pass, and observation alerts are wired source-verified; guardian-walk predation effect, interval/capacity enforcement, and small-flock egg collection are not.
- Economic viability: **Not established** — source arithmetic (**source-derived**) shows egg collection breaks even only at ≥3 dozen/day (≈38 laying hens at the 0.08 dozen/head cap, value 320c/dozen fallback in `automation-effects.ts#EGG_CENTS_PER_DOZEN` vs 700c/call); brooder+litter at interval cost ≈83,200c/yr/flock for capped health deltas. No fixed-seed 365-day runtime run was authorized or performed, so persona profitability is not claimed. Generic reference profitability (README: seeds 1–3 unprofitable) does not prove this persona.

Seed/ruleset/horizon for evidence: none — no probe run. All claims **source-verified** unless labeled **historical** (prompt §Current implementation notes) or **source-derived arithmetic**. Prior-audit status was re-checked in current source, not assumed.

Method: full prompt 76; §1 lat list via direct reads (`livestock-systems`, `livestock`, `community-welfare`, `machinery-labor`, `scheduler`, `finance`, `finance-night`, `scoring`, `tool-catalog`, `tool-plumbing`, `tools`, `crops` excerpts; `lat_locate` returned no matches for the named sections, and `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` do not exist directly under `lat.md/` per glob) plus root `README.md`/`CHANGELOG.md`; traced registry→schemas→availability→validate→invoke→handler→engine→Night→observation→ledger/NAV→invariants with grep-verified callers. No bash/tests/lint/`lat check`/providers/shell were used.

## Index
- `01-orientation.md` — Partially functional
- `02-registration.md` — Fully functional (source gates)
- `03-chore-execution.md` — Partially functional
- `04-state-effects.md` — Partially functional
- `05-alerts-and-night.md` — Partially functional
- `06-predation-interplay.md` — Partially functional (walk-alone path not functional)
- `07-profit-and-repeatability.md` — Partially functional (tech); economics not established
- `findings-and-fixes.md` — ranked findings F1–F5 with exact fixes and +/- regressions
- `verification.md` — claim-by-claim verification log

Top findings: F1 (High) guardian walk only consumes via `assignedGuardianReduction` on a predation-registered, assigned dog — a walk alone changes no predation risk on its own herd; F2 (Medium) prose intervals are not enforced and chores bypass crew capacity (direct cash charge only); F3 (Medium) `get_species_status` omits unregistered herds and due list, observation projection caps at 8.
