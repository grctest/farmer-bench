# Consequence audit — sugar beet

Audit of `prompts/consequences/crops/13-sugar-beet.md`, re-derived source-first on 2026-12-29 from the current `src/`, `lat.md/`, catalog and tool registry. Prior files in this folder were treated as historical leads only and were NOT used to establish current status.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | `opening` (sugar-beet-plannable field; dynamic `fieldId` read from state) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730-day horizon for rotation and year-boundary rows; `realism_v1` for zone/frost seams) |
| Runtime probe | **not executed** — no operator authorization; no tests, lint, typecheck, `lat check`, full checks, or live providers were run |

## Overall verdict

**Partially functional** (source-verified).

- **Technical support — Partially functional.** The core sugar-beet chain is live and reachable: catalog identity; calibrated planting windows, soil-temperature gate and crusting; 1,550 GDD phenology and frost kill; harvest window and forward-looking frost gate; measured sugar/tare quality; scoped-lifter machine binding (generic lifter refused); 20-day root holding window and Night clamp decay; paid once-only clamp protection; spot sale with state-derived grading; forward-contract coop settlement; mandatory post-root plow; 4-season field history and rotation pathogen pressure; ledger/NAV settlement. The remaining holes are material: (1) `process_harvest_lot` can launder a sample/frozen sugar-beet lot into grade `A` with an 18–22 % value premium and drops the sugar/tare/clamp `storageQuality`; (2) defoliation has no operation, field or consequence, and the 6 % `lifterBreakagePct` fallback is shielded by the scope gate; (3) `deliver_to_coop` refuses root lots and the clamp alert routes to it, while the coop contract is only reachable via automatic forward-contract delivery; (4) an unharvested sugar-beet stand writes no field-history row and carries no unharvested marker, rotation memory or plow obligation; (5) `cropQualityRefusal` has no sugar-beet branch, so no frozen/low-sugar/high-tare lot is ever refused; (6) the >1 value factor cannot lift cash because `settledValueFactor` is never persisted; (7) clamp mass loss is charged twice; (8) root frost exposure is event-gated and names the wrong enabling tool.
- **Economic result — Not verifiable without a probe.** The bands are reproducible from current formulas (sugar 11–21 %, tare 4–20 %, value factor 0.75–1.2, 20-day holding window, 1,200 c clamp protection, 0.8x unsigned contract fallback, 18 % wash/pack value premium), but no fixed-seed dispatcher invocation was authorised, so realised cash/NAV after a full season is not claimed.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| **source-verified** | Symbol read in current `src/` with a traced live caller chain; path arithmetic derived from the code. |
| **committed-artifact** | Value/behaviour read from committed catalog JSON (`src/farmbench/catalog/data/**`). |
| **runtime-probed** | Not used — no probe was authorised or run. |
| **historical** | Applies only to prior entries named under "Resolved since prior audit" in `findings-and-fixes.md`. |

## Coverage caveats

- No runtime probe, test, lint, typecheck, `lat check`, full check or live provider was run; every technical claim is `source-verified` or `committed-artifact`.
- Dynamic ids (`fieldId`, `lotId`, `machineId`, contract id) are described by role; no id values are invented.
- `equipmentId` (`beet_defoliator_lifter`) is distinguished from instance `machineId`; `sugar_beet` (crop catalogue id) is distinguished from a stand or inventory lot.
- A helper/constant/notice is not counted as live without a caller. The dead `lifterBreakagePct` fallback, the unregistered `sign_forward_contract` string and the unreferenced `settledValueFactor` write path are reported as such.
- Year-boundary claims use the 730-day horizon; `advancePhase` rolls `day 365 → 1, yearIndex+1` without resetting fields or inventory (`src/farmbench/engine/clock.ts#advancePhase`).
- Zone/frost seam uses `realism_v1`; sugar-beet planting/harvest follow the same whole-field helpers via `crop-zones.ts#plantZone`/`cropWeatherStress`.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
