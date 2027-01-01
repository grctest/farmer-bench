# The seed-production farmer (seed SKUs as the product)

Static audit report for `prompts/scenario-prompts/99-seed-production-farmer.md`, re-derived from current source on 2026-12-29.

## Evidence provenance

| Field | Value |
|---|---|
| Audit date | 2026-12-29 |
| Source revision | current working tree (no commit pinned) |
| Seed (proposed probe) | `scenario-crops-only` (read-only opening-state instantiation only) |
| rulesetId | `realism_v1` |
| Opening scenario | `buildStartingState` default: field `F-001` (40 ac), cash 10,000,000¢, `planter_8row`, `combine_class7`, `sprayer_pull_60ft`, clock year 0 day 1 morning |
| Difficulty / observability | `standard` / `full` |
| Horizon | 365 days, 4 phases/day (no dispatcher run performed) |
| Runtime probe | **not performed** — no fixed-seed 365-day dispatcher run, no live model provider, no `bun test` |
| Evidence classes | `source-verified` for every claim; read-only module import for registry/schema/opening-state checks |

## Overall verdict

**Functional for certified seed production (post-remediation; source-verified and regression-tested).**

- **Technical support: Functional.** The full seed-production loop is now reachable through public tools: buy/plant an approved seed SKU under a signed specialty contract, harvest, `condition_seed_lot` to mint a certified seed lot from the persisted seed-chain snapshot at a priced conditioning cost, then `sell_seed` at the state-derived seed-production price (with a fail-closed exit gate). Grain cleanout evidence is supplied through `clean_implement` and read from machinery state, so the specialty premium path also settles. `relicense_seed`, `refuge_record`, saved-seed quality derivation, isolation validation and the `relicense_seed` schema are live and verified.
- **Economic result: viable (source-verified and regression-tested); no fixed-seed profitability probe was run.** Certified seed sale settles from state-derived prices; contaminated lots are refused with `SEED_DISPOSAL` and no payable cash; purchased input seed cannot be flipped as produced seed.

## Stage verdicts

| Stage | Verdict | Core reason |
|---|---|---|
| 1 Identity and isolation | Functional | SKU gate now fails closed on unresolved `contractId`; planting snapshots seed identity so consumed seed lots keep their chain; `record_isolation` rejects unknown targets and persists a measured distance |
| 2 Purity gates | Functional | Isolation and refuge gates fire and fail closed; off-type comes from engine-derived seed purity; failed gates reject the premium at zero with an explicit 40¢/bu feed-diversion path |
| 3 Saved seed | Functional | Saved-seed quality/licence claims are rejected, the 50,000¢ fine is posted once per lot under a once-key, and activation depends on persisted lot state (caller flags are echoed as ignored) |
| 4 Relicensing | Functional | `relicense_seed` is idempotent, clears `stewardshipAuditPassed`, charges already-licensed lots nothing, and accepts both `seedLotId` and `seed_lot_id` in its closed schema |
| 5 Profit and recurrence | Functional | Certified seed conditioning and sale settle through the specialty path; a seed-production scenario and counterfactual persona lens are published |

## Pre-remediation snapshot (original audit verdicts, preserved)

- Original overall verdict: **Not functional for seed production as specified (source-verified).**
- Original stage verdicts: 1–4 Partially functional, 5 Not functional.
- Original findings status: SP-C1, SP-C2, SP-01, SP-03, SP-04, SP-05, SP-06, SP-07, SP-08, SP-09, SP-10, SP-11, SP-12 all open.
- The original evidence and trace details remain below and in the stage files; see `findings-and-fixes.md#implementation-status` for the remediation record.

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| SP-C1 | Critical | No certification/conditioning or sale path for seed lots: harvest mints grain, `byproductSaleGate` refuses every `seed-*` lot, and no registered tool sells seed |
| SP-C2 | Critical | Grain cleanout gate is unsatisfiable via the public surface (planter/combine cannot be registered in the hygiene seam), so every IP/seed-programme premium settlement returns `IDENTITY_GATES_FAILED` |
| SP-01 | High | Activation trusts caller `usedSavedTraitSeed`/`savedTraitSeed` flags and `postStewardshipFine` posts without a per-lot once-key, so one saved lot can be fined repeatedly |
| SP-03 | High | `seedSkuGateMet` fails open when no programme id resolves; an unknown/unsigned `contractId` bypasses the approved-SKU gate, and the zoned path trusts a caller `seedSkuId` |
| SP-04 | High | Seed identity evidence is not snapshotted at planting: once the ordered seed lot is fully consumed it is deleted, so `approvedSkuId`/`offTypePct` disappear and the gates fail closed (or a leftover bag silently supplies them) |
| SP-05 | High | `order_input` accepts caller-authored `purity`, `germinationPct`, `vigor` and `traitLicensed` and stamps them as lot quality/licence evidence, letting a caller pass the off-type gate and dodge the stewardship fine |
| SP-06 | High | Refuge gate never fires: no `SPECIALTY_PROGRAMME_TERMS` entry publishes a refuge record, so `refugeOrderGate` always passes and the settlement refuge check only runs on caller-volunteered acres |
| SP-07 | Medium | `relicense_seed` closes via an application-string receipt, re-posts the 50,000¢ fine on every call, charges already-licensed lots, and never clears `specialtyIdentity.stewardshipAuditPassed` |
| SP-08 | Medium | The IP failed-lot discount path (`failedLotPriceCents`/`identityPreservedSettlementCents` failure branch) is unreachable for gated sales; a breach blocks at zero settlement while the docs describe a 40¢/bu downgrade |
| SP-09 | Medium | `record_isolation` returns `OK` for an unknown `fieldId`/`lotId` (silent no-op in `withFieldIdentity`/`withLotIdentity`) |
| SP-10 | Low | `relicense_seed`'s closed provider schema omits `seedLotId` while its description instructs `seedLotId` (only `seed_lot_id` is admitted) |
| SP-11 | Low | `landRightsAdvisory.seedProductionContractQuoteCents` advertises a 20% seed-production contract quote that has no settlement path |
| SP-12 | Low | No `99-seed-production-farmer` scenario or counterfactual lens exists in `SCENARIOS` / `COUNTERFACTUAL_LENSES`, despite the prompt citing a seed-production lens in the sweep |

## Report contents

- [stage-1-identity-and-isolation.md](stage-1-identity-and-isolation.md)
- [stage-2-purity-gates.md](stage-2-purity-gates.md)
- [stage-3-saved-seed.md](stage-3-saved-seed.md)
- [stage-4-relicensing.md](stage-4-relicensing.md)
- [stage-5-profit-and-recurrence.md](stage-5-profit-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read `lat.md/` non-test docs, root `README.md` and `CHANGELOG.md`, then re-derived every claim from `src/farmbench`.
- Registry, phase, availability and schema checks were read-only imports of `TOOL_REGISTRY`, `providerVisibleTools` and `exportToolSchemas` (no tool invocation, no tick, no provider). Opening-state fields came from a read-only `createRun({ seed: 'scenario-crops-only' })`.
- No runtime probe was run; every finding is `source-verified`.
- Scope guardrails respected: no livestock/greenhouse/home/succession work; no files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified.
