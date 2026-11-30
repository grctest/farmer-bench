# Stage 5 — Control installation

**Verdict: fully functional — prior schema/unit gaps resolved** (source-verified). `installWildlifeControl:595-695` charges `field.acres × costCentsPerAcre` once (goose: `bird_netting` 3,400¢/0.7, `repellent` 900¢/0.38), enforces the 4-control cap (`:615`), habituation (`controlEfficacy:262-281`), and rejects duplicates/insufficient cash/below-threshold before posting. The public tool admits `advisoryOnly` in a hand-written schema (`tools/registry/wildlife.ts:111-117`) and enforces payback by default (`:130`); acres-scaled totals are echoed. Gates all PASS. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events-breadth.ts`, `events.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
