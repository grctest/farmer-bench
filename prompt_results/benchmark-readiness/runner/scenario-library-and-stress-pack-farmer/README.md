# Scenario library and stress-pack readiness audit

Narrow systems audit of scenario declarations, validation guards, families/packs, loading/running, seed sets and persona falsifiability.

Design references read: `README.md`, `lat.md/runner-scripts.md#Personas and scenarios`, `#Stress packs and scenario families`, `#Scenario library validation`, `#Difficulty, conduct, and stewardship`, and `lat.md/runner-internals.md#Session snapshots and perturbation`.

## Documents

- [Stage 01 — Scenario inventory](stage-01-scenario-inventory.md)
- [Stage 02 — Field allowlist](stage-02-field-allowlist.md)
- [Stage 03 — Forbidden rule fields](stage-03-forbidden-rule-fields.md)
- [Stage 04 — Value bounds](stage-04-value-bounds.md)
- [Stage 05 — Families and packs](stage-05-families-and-packs.md)
- [Stage 06 — Validation entry points](stage-06-validation-entry-points.md)
- [Stage 07 — Loading and running](stage-07-loading-and-running.md)
- [Stage 08 — Seed sets](stage-08-seed-sets.md)
- [Stage 09 — Personas](stage-09-personas.md)
- [Stage 10 — Dominance](stage-10-dominance.md)
- [Stage 11 — Evidence](stage-11-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Result at a glance

- 33 unique scenarios, 26 families, 2 stress packs; every family and pack id resolves through `loadScenario`; `assertScenarioLibrary()` and `assertScenarioRulesImmutable()` pass.
- All tested bad scenarios (forbidden rule fields, unknown fields, unknown drivers, bad bounds, unknown stance/pair) are rejected, with `missing` correctly accepted as the fourth observability level.
- `SCENARIO_FIELDS` and `FORBIDDEN_RULE_FIELDS` are exported on the ops surface and present in the regenerated API manifest.
- `evaluatePersonaSignature` now fails closed (`RangeError`) for an unknown persona id; `runScenario` validates the library before execution; and `farmbench scenario list|run|family|seeds` exposes the scenario library to an operator.
- `assertScenarioFamilies()` remains the only module-load guard, as documented.

## Final verdict (post-implementation)

Every finding in [findings-and-fixes.md](findings-and-fixes.md) is resolved and verified: F1, F2, F3 and F5 are implemented with regression tests and probes; F4 is already disclosed through `familyFidelityReport`/`driverRealismReport` and the lat.md docs. Scenario validation, family/pack referential integrity, seed expansion, persona signature falsification and scenario execution are all live, observable and reachable from the public ops surface and the CLI.

See [verification.md](verification.md) for the exact commands run and their exit codes, and the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md) for per-finding details.
