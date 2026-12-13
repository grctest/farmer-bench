# Consequence audit - oats

Fresh source-only audit of `oats` (GDD base 4.4 / upper 29 / 1100 C-days, no
vernalization; plant Mar 20-Apr 25, optimum Apr 1-15; harvest Jul 5-25; 90 bu/ac
ceiling, 400 c/bu; seed 2.5 bu/ac at the 32 lb/bu oats bushel, 0.85 stand; N
reference 60 lb/ac; flags `stubble_crop`, `storage_sensitive`, `straw_yielding`;
water peak boot). Oats is also an intercrop nurse companion (`oats_nurse`), so
the audit checks that the companion path cannot mint a grain lot. The prompt's
nominal path is `prompt_results/consequences/crops/oats/`; this rerun was
assigned `prompt_results/consequences/crops/05-oats/`, used here. The older
run under `crops/oats` was historical only.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` (no zones/grid) |
| Opening scenario | standard diversified farm with opening fields |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary rows |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - catalog JSON and `lat.md/`.
- **runtime-probed** - none in this audit.
- **historical** - prior audits/prompt text only.

## Overall verdict

**Partially functional.** Technical support: the 32 lb/bu basis is used
consistently for seed conversion, the grain-handling profile, the grade band
and lot settlement; spring-grain planting tiers and the 4 C soil gate, frost
kill, boot-stage water stress, harvest combine/moisture/shatter handling, straw
byproduct, storage-sensitive Night spoilage, mould index, grade aging, sale
refusal and settlement all have live callers. The oats nurse companion is a
separate intercrop record and cannot mint a grain lot.

Gaps: the Jul 5-25 harvest window is advisory for oats; an unharvested or
terminated oats year leaves no carryover marker or history row; field
Fusarium/DON truth is not stamped on oats lots (only storage mould risk
reaches grade); the zoned path omits the generic shatter curve; and elevator
shrink is null for oats. Economic result: a normal season is coherent, but
abandoning the crop is too cheap and a field-DON lot can escape the refusal
channel.

Severity counts: Critical 0 - High 1 - Medium 3 - Low 2.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Catalog calendar, GDD, seeding and economics provenance are `confidence:
  low`; magnitudes are estimates.
- No runtime probe: stand, yield, moisture and spoilage trajectories are
  source-derived only.
- `winter_wheat` and `corn` are comparison crops only.
- `realism_v1` cool-site/wet-harvest seams were read in source but not run.
