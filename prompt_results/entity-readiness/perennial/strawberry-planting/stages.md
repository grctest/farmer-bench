# Stage verdict table — strawberry planting block

All verdicts are source-verified on 2026-12-29; no runtime probe was run.
`Functional` means the stage's stated mechanics resolve and are wired in
current source; `Partially functional` means at least one advertised sub-mechanic
is dead, incomplete, or misleading.

| # | Stage | Verdict | Evidence | Findings |
|---|---|---|---|---|
| 1 | Identity, catalog exclusion and discovery | Functional | `PERENNIAL_PROFILES.strawberry`; `CROP_IDS` excludes it; profile/status tools state-derived | — |
| 2 | Establishment and block creation | Functional (economically gated) | `establishBlock`; `perennialBlockValueCents`; structure + ledger; rollback | F-09 |
| 3 | Training system and crop load | Functional (thinning optional) | `TRAINING_SYSTEM_FACTORS`; `thinFruit` 0–100, window 90–150, once/year | F-04 |
| 4 | Dormant pruning and annual work | Functional | `pruneBlock` window 340–60, season guard, `applyBlockWork`, ×0.85 factor | — |
| 5 | Multi-year maturation and bearing gate | Functional | `harvestBlock` age gate; 1-year strawberry admits in-year harvest; provisional tag | — (ST-01 caveat) |
| 6 | Yield factor mechanics | Partially functional | base/unpruned/overload/biennial/noise/clamp all present; disease term has no in-season writer | F-02 |
| 7 | Harvest and grade | Partially functional | grade thresholds 0.85/0.7, fruit lot, dedupe guards, history cap 4 | F-01 |
| 8 | Sale and outlet gates | Partially functional | book-value price, lien gate, other outlets share refusal/disposal | F-01, F-07 |
| 9 | NAV, value and removal | Functional (no age term) | structure undepreciated; `removeBlock` single credit; lien guard; no age-based salvage claim | F-10 |
| 10 | Alerts and observation | Partially functional | prune/thin ids + enabling tools; observation block; pre-window "late" bug | F-05, F-06, F-08 |
| 11 | Failure modes and recovery | Functional (with F-01 caveat) | specific non-destructive refusals; disposal recovery indirect | F-01 |
| 12 | Profit, invariants and repeatability | Partially functional | persistence + invariants hold; economics thin; not runtime-probed | F-01, F-02, F-03, F-09 |

## Overall verdict

**Partially functional** — technical support is largely present and source-wired;
economically the entity is thin-margin on 1 acre and unreachable from the
canonical opening without liquidation; not runtime-probed.

