# Stage verdicts — apple perennial block

Source-first audit, 2026-12-29. All rows `source-verified`; runtime not
re-probed.

| # | Stage | Verdict | Summary |
|---|---|---|---|
| 1 | Identity, catalog exclusion and discovery | Functional | `apple` exists in `PERENNIAL_PROFILES`; absent from `CROP_IDS`; guard + profile/status tools exposed |
| 2 | Establishment and block creation | Functional | Empty-field/cash/training gates; one equipment/cash posting; `PERENNIAL-<fieldId>` structure at condition 100 |
| 3 | Training system and crop load | Functional | Four systems with yield/cost factors; `thinFruit` bounded 0–100, windowed, once per year; overload penalty applies |
| 4 | Dormant pruning and annual work | Functional | Wrap-aware 350–70 window and season guard; paid via `applyBlockWork`; unpruned block ×0.85 applied at harvest |
| 5 | Multi-year maturation and bearing gate | Functional (by design) | `NOT_BEARING` while age < 4; `bearsWithinHorizon` and payback alert disclose that no apple sale fits one 365-day run |
| 6 | Yield factor mechanics | Functional | Base, unprune, overload, biennial, noise, clamp and round terms all present; persisted via block state |
| 7 | Harvest and grade | Functional | Grade thresholds 0.85/0.70/else at factors 1/0.85/0.65; `FRUIT-<field>-<year>` lot; once-per-year and history bound 4 |
| 8 | Sale and outlet gates | Functional | `sellPerennialFruitLot` prices from lot book value, honours lien + refusal; other outlets refuse/dispose without minting |
| 9 | NAV, value and removal | Partially functional | Value/removal structure logic is sound, but monthly structure wear means NAV is not undepreciated as stated (FY-APP-01) |
| 10 | Alerts and observation | Functional | prune/thin alerts with late-severity and enabling tools; buildObservation surfaces age/load/due dates/next tool |
| 11 | Failure modes and recovery | Functional (one Low gap) | Rejections are specific and non-destructive; occupancy guard omits intercrop (FY-APP-02), schema parity gaps (FY-APP-03) |
| 12 | Profit, invariants and repeatability | Not runtime-probed | State fields are clock-relative and persist; source arithmetic shows a capital loss in year 1 with no bearing harvest |

## Overall verdict

**Partially functional** — the apple block is a complete, source-verified
multi-year capital mechanic, but it cannot sell fruit in the scored 365-day
horizon by design and its NAV basis is written down monthly, contrary to the
stated undepreciated-asset description.


## Post-implementation status (2026-12-29 working tree)

All Low findings from the original audit are now implemented and verified
(regression file `tests/unit/entity-readiness/perennial-apple-orchard.test.ts`):

- **Stage 9 (NAV, value and removal)** — now **Functional**: `PERENNIAL-`
  structures are excluded from monthly structure wear, so NAV and removal
  salvage use the undepreciated establishment basis (FY-APP-01).
- **Stage 11 (failure modes)** — both Low gaps closed: active intercrop
  co-occupancy returns `FIELD_OCCUPIED` (FY-APP-02) and the `sell_perennial_fruit`
  / `record_block_yield` required arguments are enforced at validation
  (FY-APP-03).

The multi-year bearing gate is unchanged by design: apple cannot bear inside a
single 365-day run.
