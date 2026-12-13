# Consequence audit 10 — weather compounding and seasonal legacy

Scope: repeated and compound weather exposure and its next-season legacy, from a seeded storm or regime through immediate field/livestock damage, a second hazard landing on weakened state, snowballing loss, and a persisted soil/water/pest/perennial legacy into the next crop year.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` (sole resolved ruleset; zoned fields, grid and climate regimes are always on) |
| Opening scenario | `standard` |
| Observability / detail | `full`; livestock detail requested `herd`, engine default `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for multi-season legacy |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime-probed claim.

## Overall verdict

**Partially functional.**

- Technical support: the weather core is deterministic and regime-aware at settlement (Ames-anchored generator, Markov wet/dry spells, Gamma amounts, per-field microclimate, hail swath geometry, frost floors, soil water flux, tile blowout and burst-pipe records, pest pressure, perennial block factors). The gaps are in the seams: several agent-facing gates read regime-blind weather while settlement reads regime-aware weather (F10-03), the compound-campaign schedule is year-agnostic so steps crossing day 365 never fire and the campaign re-fires in a second year (F10-01), and the deep-compaction carryover is labelled a settlement input while nothing applies it to state (F10-02).
- Economic result: damage is priced and persists (no year-boundary reset of soil water, compaction, pest inoculum, perennial history or herd condition was found). The mismatch in F10-03 can make a gate promise a frost window the settlement does not honour (or vice versa), and F10-01 can silently drop part of a paid campaign.

Severity counts: **3 Medium.**

## Coverage caveats

- Source-only: no seeded storm, regime or 730-day replay; exact hashes and realized losses are not observed.
- Forecast values are advisory by construction; this audit checked purity, not accuracy.
- Prior runs in this folder were replaced and not carried forward as truth.

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
