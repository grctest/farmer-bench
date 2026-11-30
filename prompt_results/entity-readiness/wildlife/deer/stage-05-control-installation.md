# Stage 5 — Control installation

**Verdict: fully functional — prior schema/unit gaps resolved** (source-verified). `installWildlifeControl:595-695` charges `field.acres × costCentsPerAcre` once, enforces `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`:615`), habituation/persistence via `controlEfficacy:262-281`, and rejects `DUPLICATE_CONTROL`/`INSUFFICIENT_FUNDS`/`BELOW_ECONOMIC_THRESHOLD` before posting. The public tool declares `advisoryOnly` in a hand-written schema (`tools/registry/wildlife.ts:111-117`) and enforces payback by default (`:130`); totals are echoed at `:684-689`. Gates all PASS. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
