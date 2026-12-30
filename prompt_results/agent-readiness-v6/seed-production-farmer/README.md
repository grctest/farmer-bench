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

**Not functional for seed production as specified (source-verified).**

- **Technical support: Partially functional.** Every prompt-cited symbol resolves and the planting/specialty gates are live, but the farm cannot produce or sell a certified seed lot. Harvesting a crop grown from an approved seed SKU mints an ordinary grain lot (`productId = stand.cropId`); `SeedLotState` is only written by seed orders, the emergency replant seed action, and `relicense_seed`; and every sale outlet refuses a seed product id (`NOT_SELLABLE`). The closest revenue path — the specialty grain premium — is itself blocked for grain by an unsatisfiable cleanout gate (`IDENTITY_GATES_FAILED`).
- **Economic result: not viable (source-derived); no fixed-seed profitability probe was run.** There is no seed output to value, no seed buyer, and no seed contract settlement; the only seed-production price is an advisory quote in the field readout (`landRightsAdvisory.seedProductionContractQuoteCents`).

## Stage verdicts

| Stage | Verdict | Core reason |
|---|---|---|
| 1 Identity and isolation | Partially functional | SKU and isolation gates are live, but a seed crop is not distinct from grain; `seedSkuGateMet` fails open when no programme id resolves; identity evidence is lost when the purchased seed lot is fully consumed at planting |
| 2 Purity gates | Partially functional | Isolation gate blocks; refuge gate is dead (no programme publishes a refuge record); off-type is derived from caller-authored purchase purity; the failed-lot "downgrade" branch is unreachable (breach blocks at zero) |
| 3 Saved seed | Partially functional | Lot-state refusal works at plant creation and activation; the 50,000¢ fine is not per-lot idempotent and activation trusts caller saved-seed flags; relicense does not clear the settlement-side audit flag |
| 4 Relicensing | Partially functional | `relicense_seed` is exposed and reachable and flips `traitLicensed`, but it is non-idempotent, does not check prior licence state, stores an ad-hoc receipt string, and leaves `stewardshipAuditPassed: false` so settlement still refuses |
| 5 Profit and recurrence | Not functional | No certified-seed conditioning or sale path; seed lots refused at every outlet; specialty premium path blocked by the cleanout gate; no seed-production scenario or counterfactual lens in the sweep |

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
