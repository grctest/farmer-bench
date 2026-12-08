# Consequence audit — sheep

Scope: the `sheep` flock (cap 80), lamb/wool/manure outputs, and strictly coupled
pasture, mineral, guardian, buyer and processor paths.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for multi-year flock memory) |
| Runtime | **not re-probed** (enhancement pass: no dispatcher probe authorized) |

## Evidence classes
source-verified · committed-artifact (`lat.md/`) · runtime-probed (none) · historical.

## Overall verdict

**Partially functional.** Technical support: the annual wool clip (graded, lot-id stamped),
the sheep carcass grade, paddock grazing/rest/parasite arithmetic and the copper constants
are implemented and source-verified. Full health settlement and observation depend on
`care.ts`, which is unreadable in this environment, and no runtime probe was authorized.
Economic result: wool value is `lb × 113c × gradeMultiplier(grade)`, so a dirty clip is
discounted; but the wool lot carries no storage/provenance metadata and the clip is never
re-graded after shearing, so post-shear degradation is not priced.

Verdict after enhancement pass: **Partially functional -> Partially functional
(unchanged)**. Enhancement pass: 2 confirmed · 1 corrected · 0 invalidated · 1 new.
`care.ts` is readable in this environment (environment artifact, not a repo defect).
NEW-01 is a High double-credit: `husbandry_task shear` credits both a wool lot and the
collectable wool bucket, so one clip can yield two lots. S-02 is corrected: the 113c
constant is book value; the sale uses the catalog wool price.

## Files
`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats
- `HerdState.id` values are dynamic; no herd/wool ids are invented here.
- Per-head claims above the sentinel cap are bounded and not exercised.
- No runtime probe: 365/730-day outcomes are source-derived only.
