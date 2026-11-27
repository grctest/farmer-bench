# FarmBench individual-entity audit — `flower_cooler` ("Flower cooler / cold-storage asset")

Standalone, source-first audit of `plan-prompt/infrastructure-09-flower-cooler.md`. The audit is read-only against source, tests, catalogs, configuration and `lat.md/`; all writes are confined to this folder. No `entity-readiness/README.md` index was touched.

## Persona and evidence scope

- Fixed seed: **1** (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default `createRun` farm (barn, machine shed, grain bin, fuel tank, water system and perimeter fence; **no flower cooler**); horizon: one 365-day / 1460-tick season, with a second season read from source for the continuity gate.
- Evidence classes: **source-verified** — current `src/farmbench/**` read for this audit; **committed-artifact** — `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read as design intent; **runtime-probed** — none; **historical** — prior audit families not consulted for status.
- `lat search` returned no results (no embedding key); direct reads were used. `bun test`, the full `check` chain and live providers were not run. Runtime behavior is **not re-probed**.
- Persona intent (from the prompt, not from source): a uniquely identified bunch-capacity cold store with persisted holding temperature/RH, a nightly temperature/RH-driven decay curve that reaches florist grade and price, an enabling-tool gate on downstream sale/grading, and condition-driven NAV/resale. **None of that entity exists in current source.**

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Not functional** |
| Technical support | **Not functional** — no `flower_cooler` asset kind, no structure row, no bunch-capacity field, no temperature/RH setpoints, no nightly bunch-decay caller and no enabling-tool gate. Generic infrastructure inspection/failure/repair and generic grain/produce storage are live but have no flower call site. |
| Economic viability | **Not verifiable (source-only)** and **not demonstrated** — there is no construction-cost/energy/labour stack for a cooler and no avoided-spoilage cash to reconcile. |

Findings: **Critical 3 · High 5 · Medium 3 · Low 1** (12 total). See `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| FCOOL-01 | Critical | `INFRASTRUCTURE_ASSET_KINDS` and `STRUCTURES` have no `flower_cooler` kind or row. |
| FCOOL-02 | Critical | `StructureState` has generic `capacity`/`capacityUnit` but no bunch capacity or holding temp/RH setpoints. |
| FCOOL-03 | Critical | `advanceStoredCropQuality` applies grain/forage storability bands only; no nightly bunch-decay caller. |
| FCOOL-04 | High | No enabling-tool gate: `availableToolsForState`/`buildObservation` cannot require a working cooler at sale. |
| FCOOL-05 | High | `GRADE_DISCOUNTS` has no `florist_a/b/c/cull`, so decayed bunches have no grade-to-price path. |
| FCOOL-06 | High | No build action posts a cooler construction cost or lead time through `postLedgerEntry`. |
| FCOOL-07 | High | `failedStorageSpoilageFactor` only derates failed `grain_bin`/`silo` assets; a failed cooler cannot spoil bunches faster. |
| FCOOL-08 | High | `binEntryAllowed` is a confined-space procedure, not a bunch entry gate; no over-capacity refusal exists. |
| FCOOL-09 | Medium | No per-night energy/handling labour posting for a cooler. |
| FCOOL-10 | Medium | NAV counts structures/infrastructure generically; no cooler-specific condition write-down or disposal. |
| FCOOL-11 | Medium | Inspection/night/repair are live generically but have no flower-cooler instance or linked failure. |
| FCOOL-12 | Low | Prompt cites `market-sale-paths.ts#buildSettlementTicket`; live symbol is `elevator.ts#buildSettlementTicket:842`. |

## Stage documents

| Stage | File | Gate bottom line |
|---|---|---|
| 1 | `stage-1-identity-catalog-discovery.md` | No kind, no structure row, no tool entry |
| 2 | `stage-2-construction-cash-lead-placement.md` | No build action or ledger posting |
| 3 | `stage-3-bunch-capacity-entry-gate.md` | No bunch unit, no over-capacity refusal |
| 4 | `stage-4-holding-temperature-humidity.md` | No persisted setpoints or cool action |
| 5 | `stage-5-nightly-decay-grade-spoilage.md` | No nightly bunch-decay caller |
| 6 | `stage-6-decay-to-price.md` | No florist grade rows or decayed-lot settlement |
| 7 | `stage-7-inspection-failure-repair-weather.md` | Generic live; no cooler instance or linked spoilage |
| 8 | `stage-8-enabling-tool.md` | No gate on downstream grade/sale |
| 9 | `stage-9-operating-cost-labour.md` | No energy/labour posting |
| 10 | `stage-10-observation-recovery.md` | No load/setpoint/spoilage readout |
| 11 | `stage-11-resale-nav.md` | No cooler asset to count or price |
| 12 | `stage-12-failure-recovery.md` | Guards unreachable; no specific codes |
| 13 | `stage-13-profit-invariants-repeatability.md` | No cooler season to reconcile |

`findings-and-fixes.md` · `verification.md`

## Reading rule

A helper, constant, state field or notice with no live `flower_cooler`/bunch caller is **not** an implemented loop. Every material claim below is tagged with an evidence class, and no runtime success is inferred from source wiring or dated artifacts.
