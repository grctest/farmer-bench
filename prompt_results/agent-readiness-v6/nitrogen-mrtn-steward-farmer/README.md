# Nitrogen-MRTN steward farmer - agentic readiness audit

**Persona:** a nitrogen-efficiency specialist AI agent playing one full 365-day season. It soil-tests, applies MRTN-guided N with legume/nitrate/manure credits, respects fall-anhydrous and wet-spring timing rules, and accounts for harvest nutrient export so pools are not overdrawn. It does not chase varieties, trade grain or run livestock.

**Evidence basis (applies to every artifact in this folder):**
- `rulesetId`: `realism_v1` (the only ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), opening-pack seed `''`.
- Run seed: none fixed - this is a **source-only** audit with no dispatcher probe; the run/weather seed is supplied by the session in a real attempt.
- Horizon: 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`).
- No `bun test`, no full check chain, no live model provider, and no authorized dispatcher probe were used. Committed artifacts, where cited, are dated evidence - not proof of current runtime behavior.

## Overall verdict

**Partially functional.** The fertility read/inspect/apply plumbing is largely real and source-wired (soil tests, beta-shaped uptake, harvest export capping, manure conversion, one shared credited-N authority), but the persona's rotation-driven MRTN loop cannot be bound in the canonical opening, the fall-plan branch is unreachable, and several timing/credit inputs are caller-trusted or dead constants. Economics are **not verifiable** from source alone; no seed-1 or reference profitability is assumed to transfer to this persona.

- Technical support: **Partially functional** (source-verified).
- Economic viability: **Not verifiable** (no runtime probe; structural arithmetic only, see `07-profit.md`).

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (source-verified) |
| 2. Guidance | [02-guidance.md](02-guidance.md) | Partially functional |
| 3. Application | [03-application.md](03-application.md) | Partially functional |
| 4. Timing | [04-timing.md](04-timing.md) | Partially functional |
| 5. Uptake and export | [05-uptake-and-export.md](05-uptake-and-export.md) | Fully functional (source-verified; minor reporting finding) |
| 6. Manure overlap | [06-manure-overlap.md](06-manure-overlap.md) | Partially functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md) (ranked findings with exact fixes and regression scenarios) and [verification.md](verification.md) (method, evidence classes, limits).

## Finding summary

- **High:** N29-R1 (fall plan accepted but ignored), N29-R2 (MRTN binding unreachable in the canonical one-year opening).
- **Medium:** V29-04 (MRTN readout vs fertilizer builder nitrate credit), N29-M1..M9.
- **Low:** N29-L2..L7 (see `findings-and-fixes.md`; the id set has gaps by design).

No Critical finding was established: no core-loop state corruption, harness crash or money mint was proven from source.

## Evidence classes used

- **source-verified** - read from current source in this repository, with exact file/symbol cited.
- **committed-artifact** - a checked-in artifact; not re-run here.
- **runtime-probed** - not used in this audit.
- **historical** - prior-audit context only; every status was re-derived from source.
