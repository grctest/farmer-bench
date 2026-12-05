# Small-ruminant (sheep/lamb) farmer — source-only audit (v6)

Method: manual source audit only (read/grep/lat_locate). No bash, tests,
live providers or runtime probes (operator override). Runtime behaviour is
**not re-probed**; claims source-verified / historical.

Persona (recorded, not executed): seed not probed; single realism ruleset;
livestock detail as opening scenario provides; horizon 365 days; buy sheep +
guardian_dog, pasture, breed/lamb, shear once/year, hoof/FEC/drench, sell
wool/lamb/culls.

## Verdict
- **Overall: Partially functional**
- Technical support: Partially functional (acquisition, chores, routine,
  herd-work, grazing, predation, sales gates all source-wired; husbandry_task
  shear path omits care stamps — F12-02 residual)
- Economic viability: **Not verifiable** (no fixed-seed 365-day run executed)

## Index
1. [01-orientation.md](01-orientation.md)
2. [02-acquisition.md](02-acquisition.md)
3. [03-registration-chores.md](03-registration-chores.md)
4. [04-routine-procedures.md](04-routine-procedures.md)
5. [05-health-shearing.md](05-health-shearing.md)
6. [06-predation-pasture.md](06-predation-pasture.md)
7. [07-sale-profit.md](07-sale-profit.md)
8. [findings-and-fixes.md](findings-and-fixes.md)
9. [verification.md](verification.md)

## Historical leads re-verified
- F12-01 species-chore Night wiring: fixed — `advanceSpeciesChoresNight`
  called in labor-system Night pass (:845) on both owner-only and hired paths.
- F12-02 shearRelief care fields: **partially fixed** — `shear_wool` tool via
  `shearWool` stamps care via recordCareTask; `husbandry_task shear` path in
  animal-care.ts does not. Medium, still open for that path.
- New symbols verified: DISPOSAL_COMPOUND_DEADLINE_DAYS=2,
  normalizeCalibratedSpeciesId, procedureAdjustedSaleCents.
