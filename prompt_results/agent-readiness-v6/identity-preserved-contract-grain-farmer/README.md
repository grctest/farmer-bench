# The identity-preserved / malting-barley contract grower

Static audit report for `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`, re-derived from current source on 2026-12-28.

## Evidence provenance (every artifact)

| Field | Value |
|---|---|
| Audit date | 2026-12-28 |
| Source revision | current working tree (no commit pinned for this pass) |
| Seed | `static-audit-2026-12-28` (used only to instantiate the opening state for catalog/schema inspection) |
| rulesetId | `realism_v1` (default `mergeRunConfig` from `createRun`) |
| Opening scenario | canonical default `buildStartingState` (no named scenario id); `configId: standard`, difficulty `standard`, observability `full` |
| Horizon | 365-day benchmark year (README; no dispatcher run performed) |
| Runtime probe | **not performed** — no fixed-seed 365-day dispatcher run, no live model provider, no `bun test` |
| Running opening fleet | `planter_8row`, `combine_class7`, `sprayer_pull_60ft` (one 40-acre field `F-001`) |

## Overall verdict

**Not functional** for the contract-grain persona as specified.

- **Technical support: Partially functional.** Every stage is registered, provider-visible and reachable through the public dispatcher, and most pure gates (`specialtyIdentityGates`, `maltingBarleyQuality`, `barleyProteinPctFromNitrogen`, `refugeOrderGate`, `lienSaleGuard`) are real and state-derived. However, the harvest-to-identity-to-settlement chain is blocked by an unsatisfiable cleanout gate for every IP/malting grain programme, and the same settlement surface mints specialty premiums without a signed contract.
- **Economic result: Not viable on the specialty-contract path (source-derived).** Because identity settlement cannot pass, the only payable malting-barley exits are commodity channels, where the announced contract premium is not earned through the contract. Separately, a signed specialty contract does not count as an `open contract` for `CONTRACT_DISCOUNTED_CROPS`, so the harvest base value takes the 0.8 fallback before the premium is added. No fixed-seed profitability claim is made.

## Stage verdicts

| Stage | Verdict | Core reason |
|---|---|---|
| 1 Orientation | Fully functional (source) | All five reads registered, `*` phase, no hidden state; returns terms, field and input state |
| 2 Contracting | Partially functional | Sign/file/duplicate/validation work; no contract read/list; delivery-window settlement ignores `deliveryYearIndex` |
| 3 Seed | Partially functional | Order and next-morning delivery work; refuge rule is inert (no programme publishes a refuge document); caller can attest quality/licence on saved seed |
| 4 Production | Partially functional | Plant/N/protein and spray paths exist; cleanout evidence path cannot see planter/combine cleanouts |
| 5 Harvest and identity | Not functional | `specialtyIdentityGates` cleanout gate can never be met for grain; `sample_lot` can mint a programme identity without a contract |
| 6 Settlement | Not functional | Every grain programme settlement returns `IDENTITY_GATES_FAILED`; elevator pays malting premium without a contract; delivery misses not penalised |
| 7 Profit | Not verifiable (runtime) / Not viable (source) | Contract path blocked; source arithmetic shows 0.8 fallback haircut; no seed probe |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| F25-02 | Critical | IP/malting cleanout gate is unsatisfiable via the public tool surface; all grain identity settlements fail |
| F25-03 | Critical | `sample_lot` + `settle_specialty_contract` pays specialty premiums with no signed contract (money mint) |
| F25-04 | High | Refuge requirement is dead: no programme publishes a refuge document, so `refugeOrderGate` never fires |
| F25-05 | High | `settle_elevator` pays the malting contract premium on grade alone, bypassing contract and identity gates |
| F25-06 | High | Signed specialty contract does not satisfy `CONTRACT_DISCOUNTED_CROPS`; harvest applies 0.8 fallback to the base price |
| F25-07 | High | `relicense_seed` cannot clear the stewardship gate; settlement still sees `stewardshipAuditPassed: false` and fines again |
| F25-08 | Medium | Specialty delivery window compares only day-of-year, ignoring `deliveryYearIndex` |
| F25-09 | Medium | Specialty delivery misses never post: scheduled item carries no `quantity`, so `applyDeliveryWindowMisses` ignores it |
| F25-10 | Medium | `order_input` trusts caller `purity`/`traitLicensed`/`savedSeed`; a 0.3x saved-seed order can pass identity gates |
| F25-11 | Medium | `get_malting_n_guidance` provider schema cannot express `fieldId`, so soil-N tailoring is unreachable |
| F25-12 | Low | Signed-contract scheduled delivery row remains after settlement; surfaces as an extra deadline with no enabling tool |
| F25-13 | Low | `specialtyContractDeadlines` has no caller (new duplicate of `namedDeadlines`) |
| F25-14 | Low | Profit-lever relevance reads retired seams (`extendedSystems.specialtyContracts`, flat `lot.programmeId`) |
| F25-15 | Low | `settle_specialty_contract` malting branch returns pre-malting `settlementCents` while posting the malting amount |
| F25-16 | Low | No cancel tool exists for signed specialty contracts despite the stored `cancelled` status |
| F25-17 | Low | Specialty settlement accepts fractional bushel quantities that `sellSpotLot` refuses |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-contracting.md](02-contracting.md)
- [03-seed.md](03-seed.md)
- [04-production.md](04-production.md)
- [05-harvest-identity.md](05-harvest-identity.md)
- [06-settlement.md](06-settlement.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes used: `source-verified` for all findings in this pass. No `runtime-probed` or `committed-artifact` claim is made; historical/prior report material was not relied on for current status.
- The registry/schema availability check was a read-only module import of `createRun`, `providerVisibleTools` and `exportToolSchemas` (no dispatcher tool call, no tick, no provider).
- Every named source symbol in section 4 of the prompt was resolved, its callers were traced, and dead-caller checks were recorded in [verification.md](verification.md).
- Scope guardrails respected: no livestock, processing lines, greenhouse, home or succession planning; no files under `src/`, `tests/`, catalogs or `lat.md/` were modified.

