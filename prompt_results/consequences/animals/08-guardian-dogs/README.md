# Guardian dogs (`guardian_dog`) consequence audit

## Scope
The `guardian_dog` catalog entity (housing `yard`, feed `cattle-grain`, **no products**, 0-4 working dogs,
`WORKING_DOG_CAP = 4`) and its yard/walk/assignment seam plus strictly coupled protected livestock,
carcass disposal and owner safety. Source audited under `src/farmbench`. No source, tests, catalogs,
config or `lat.md/` were modified.

## Run identity (fixed evidence setup)
- seed `42` (prompt default 1; brief fixes 42), ruleset `standard`, opening scenario
  "standard diversified farm", horizon `365` days (730 for multi-year carry-over reasoning).
- observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
  stance `pragmatist`.
- **Runtime not re-probed.** No dispatcher probe was authorized. All claims are source-derived.

## Evidence classes used
- **source-verified** - read directly in current source with `file:line`.
- **committed-artifact** - none relied on.
- **historical** - none relied on.
- **runtime-probed** - none.

## Overall verdict
**Partially functional.**

- **Technical support: partially functional.** The core loop is implemented and wired:
  buy (`buy_livestock`), care, `walk_guardian_dogs`, yard repair/watering, `assign_guardian`,
  Night predation, death-stamp clearing, disposal and liability posting all exist with live callers.
  Two reachability/consistency defects remain (range-housed dog can become permanently
  unprotectable; bite-liability is incident-driven, not disposition-driven).
- **Economic result: functional but low-margin.** A working dog has no saleable product; it is a
  capital animal with paid feed/chore/yard costs whose only return is reduced predation loss on the
  protected herd. Costs and deterrence are real and persisted; the economic value is entirely
  avoided-loss.

Verdict after enhancement pass: **Partially functional -> Partially functional (unchanged)**.
Enhancement pass: 5 confirmed · 0 corrected · 0 invalidated · 2 new. The new findings are the
hidden prerequisite that a dog's own predation seam must exist before a walk counts (NEW-01,
Medium) and the single `GUARDIAN_WALK_STALE` code hiding water/yard/health prerequisites
(NEW-02, Low). G1 is re-verified at High.

## Coverage caveats
- Neighbour/premises predation spread is not modelled (reported as a gap).
- No live probe: exact nightly kill frequencies, bite rates and 730-day carry-over outcomes are
  derived from source arithmetic, not observed.

## Files
- `gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`
