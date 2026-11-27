# FarmBench individual-entity audit — `flower_cutter` ("Flower cutting implement / crew cutter")

Standalone, source-first audit of `plan-prompt/equipment-42-flower-cutter.md`. The audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are confined to this folder. No `entity-readiness/README.md` index was touched.

## Persona and evidence scope

- Fixed seed: **1** (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default `createRun` farm (a 75 hp utility tractor in the opening fleet; **no `flower_cutter` in `starting_fleet`**); horizon: one 365-day / 1460-tick season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified** — current `src/farmbench/**` read for this audit; **committed-artifact** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed** — none; **historical** — prior audit families not consulted for status.
- `lat search` returned no results (no embedding key in this environment); `lat locate`/direct reads were used instead. `bun test`, the full `check` chain and live model providers were not run. Runtime behavior is **not re-probed**; a source-only audit can prove an absence or an arithmetic impossibility but cannot claim a dispatcher path succeeds.
- Persona intent (from the prompt, not from source): a crew-operable, tractor-hitched implement scoped exactly to `cut_flowers` and `sunflower_flowers`, with a seven-day buy/lease lead, per-cut crew hours, a grade-protecting cut, no combine fallback and a resale/auction outcome. **None of that entity exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — catalog, operation enum, exact crop scope, work-order operation, crew qualification mapping and flower-cut settlement are all absent. Generic machinery wear/lease/repair/resale and generic hiring/payroll machinery is live but has no `cut_flowers` or `sunflower_flowers` caller. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — there is no stem-cut rate, no per-cut labour bill, no grade-protected bunch sale and no fixed-seed cutter-owned NAV to reconcile. Seed-3 reference profitability is a whole-farm scripted result, not evidence for this machine. |

Findings: **Critical 4 · High 5 · Medium 3 · Low 1** (13 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FCUT-01 | Critical | No `flower_cutter` catalog row and no `cut_flowers`/`cut_stems` operation in `EQUIPMENT_OPERATIONS`. |
| FCUT-02 | Critical | `CROP_IDS` has neither `cut_flowers` nor `sunflower_flowers`, so an exact scope cannot be expressed. |
| FCUT-03 | Critical | No flower-cut work-order operation and no crew-specialty qualification mapping for it. |
| FCUT-04 | Critical | `checkMachineConfigure`/`headerCoversCrop` have no flower-cut branch, so a combine or generic mower cannot be refused for a stem cut. |
| FCUT-05 | High | No per-cut hours are booked: a flower cut has no stem-rate/acreage labour path. |
| FCUT-06 | High | Buy/lease paths are live for catalog rows, but the absent row makes the seven-day acquisition path unreachable. |
| FCUT-07 | High | Bloom stage, rain and cooler availability never reach `buildObservation` for a cut decision. |
| FCUT-08 | High | No crop-completion path books a cut, grade or stem lot. |
| FCUT-09 | High | No cool/capacity gate stops a cut from dumping stems into nonexistent bunch storage. |
| FCUT-10 | Medium | No cut-height/blade calibration kind; generic calibration cannot price a flower setup breach. |
| FCUT-11 | Medium | Exported schemas admit no flower-cut action, rate or scope argument. |
| FCUT-12 | Medium | Lay-up, cold start, service and repair are live generically but carry no flower-cutter state. |
| FCUT-13 | Low | Design-doc symbol lines cite earlier line numbers than current source; no flower text exists in the docs. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-1-identity-catalog.md` | Not exposed — no catalog row, operation or scope |
| 2 | `stage-2-acquisition.md` | Not reachable — generic buy/lease has no row to price |
| 3 | `stage-3-crop-scope-no-combine-fallback.md` | No scope, no refusal, no work-order operation |
| 4 | `stage-4-crew-and-per-cut-labour.md` | No crew binding, no qualification, no per-cut hours |
| 5 | `stage-5-field-conditions.md` | Generic weather/soil exists; no bloom gate reaches observation |
| 6 | `stage-6-settings-calibration.md` | No flower cut-height/blade setting |
| 7 | `stage-7-operation-capacity-refuel.md` | No cut capacity/cooler gate; refuel generic only |
| 8 | `stage-8-wear-service-breakdown.md` | Generic live; no flower-cutter instance to wear |
| 9 | `stage-9-repair-parts.md` | Generic live; no flower quote target |
| 10 | `stage-10-layup-cold-start.md` | Generic live; no flower-specific activation path |
| 11 | `stage-11-crop-enterprise-interaction.md` | No cut, grade or stem-lot settlement |
| 12 | `stage-12-resale-auction-nav.md` | No asset to price or count in NAV |
| 13 | `stage-13-failure-recovery.md` | Guards unreachable; no flower-specific rejection code |
| 14 | `stage-14-profit-invariants-repeatability.md` | No cutter season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live `cut_flowers`/`sunflower_flowers` caller is **not** an implemented loop. Every material claim below is tagged with an evidence class, and no runtime success is inferred from source wiring or from dated committed artifacts.
