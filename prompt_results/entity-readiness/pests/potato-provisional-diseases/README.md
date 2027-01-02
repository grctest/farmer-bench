# Potato PVY and blackleg (provisional) — FarmBench individual-entity audit

Audit of the two provisional potato disease profiles `potato_pvy` and `potato_blackleg` against
`prompts/plan-prompt/pest-07-potato-provisional-diseases.md`. Re-derived from the current source
tree on 2026-12-29. No source, test, catalog, config or `lat.md/` file was modified.

## Verdict

**Functional** for the end-to-end entity loop after the 2027-01-02 implementation pass.

- Technical support: **implemented and verified**. Both provisional profile keys resolve, are
  ranked by real weather conditions (so `potato_blackleg` is selectable), persist pressure into
  potato state during their susceptible window, and settle a proportional yield/grade loss at
  harvest. Booking and Night charging price a scouted/settled provisional profile at its own
  3,800¢/acre (PVY) or 3,200¢/acre (blackleg) cost. Scouting discloses provisional provenance,
  susceptible stages, stage eligibility and the next enabling tool; threshold alerts fire for a
  scouted provisional profile with the same disclosure; both profiles carry register rows.
- Economic result: **established by unit and harvest-level verification** (not a 365-day
  profit probe). The treatment cost is charged from state at the profile's published price, and
  a high PVY pressure lowers the harvested lot value against a clean stand with no phantom loss at
  zero pressure.
- Remaining verification limits: a full fixed-seed 365-day dispatcher run was not executed in this
  parallel work pass, and the deprecation/regeneration of golden/reference artifacts that assumed
  the old insertion-order provisional tie-break was intentionally skipped.

### Original audit verdict (2026-12-29, preserved as audit evidence)

**Not functional** for the end-to-end entity loop.

- Technical support: **partial, advisory-only**. Both profile keys resolve, their published constants
  and the seeded bounded pressure math exist, and their names reach advisory/observation surfaces.
  No live path converts their pressure into persisted crop loss, grade change, ledger cost, or
  resistance; the profiles are shadowed by `potato_late_blight` and by the dedicated
  `potatoBlightPressure` settlement band.
- Economic result: **not established**. The declared 3,800¢/acre (PVY) and 3,200¢/acre (blackleg)
  treatment costs are never charged (the potato fungicide guild resolves to `potato_late_blight`
  at 4,200¢/acre), so no fixed-seed 365-day profit reconciliation exists for these two profiles.

## Audit configuration

- Seed (reference for any re-probe): `farmbench` (the decoder fallback used throughout the engine).
- Ruleset: `standard`.
- Opening scenario: one-year standard farm, one potato field planted inside the published
  Mar 25–May 5 window, no pre-existing scouting history.
- Horizon: 365 run-days, 4 phases/day, year index 0; a second potato season for the repeatability
  check.
- Runtime probing: **not performed** (no explicit operator authorization). Every material claim
  below is `source-verified`, derived from the current tree; committed artifacts were not used.

## Evidence classes

- `source-verified` — read directly from the current source tree in this pass.
- `source-derived` — arithmetic from current constants (cannot prove a dispatcher path succeeds).
- `committed-artifact` — not used.
- `runtime-probed` — not used.
- `historical` — prior report content, referenced only for context, never as current fact.

## Report contents

- [stages.md](stages.md) — stage-level verdict matrix
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md)
- [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md)
- [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md)
- [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md)
- [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Headline result

The two profiles are intentionally provisional advisory stubs (source comment at
`src/farmbench/engine/pests.ts:442-444`). They are not one collapsed key: `potato_pvy` and
`potato_blackleg` are distinct `PEST_PROFILES` entries. However, because `profileForCropState`
tie-breaks equal pressure by insertion order and selects provisional profiles only when
`includeProvisional` is set, the practical reachable set is a single key: `potato_pvy`, and only
at the `emergence` stage. `potato_blackleg` cannot be selected by any selector in production.
