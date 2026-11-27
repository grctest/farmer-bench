# Identity-preserved-settlement farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — conforming IP lots earn a capped premium, failed lots a discount, and identity gates fail closed — can run a full 365-day season through FarmBench's public tool surface. The persona signs a specialty contract, documents cleanout and isolation, samples lots and verifies that a conforming lot earns the premium while a failed lot is discounted or rejected. It does not audit general grain marketing, livestock or home life.

## Scope and method

- Grounded in the non-test `lat.md` docs, especially [[lat.md/compliance-trade]], [[lat.md/marketing-channels]], [[lat.md/catalog-domains]], plus [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/events-markets]], [[lat.md/enterprise-economics]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]] and the root `README.md`.
- Every section-4 symbol was opened in current source: `identityPreservedSettlementCents`, `ipPremiumCents`, `specialtyIdentityGates`, `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet`, `refugeComplianceMet`, `FAILED_LOT_DISCOUNT_CENTS_PER_BU`, `specialtyMarketToolEntries`, plus `record_isolation`/`sample_lot`/`deriveIdentityRecord` and the observation/schema helpers. Callers, dispatcher registration, provider-schema expressibility, ledger posting and the reference artifact were traced. No live model provider was invoked.
- A fixed-seed (`--seed 1`) probe was attempted; the shared 9p mount injected `EIO reading ...` for every `bun` CLI file on every retry. No probe result is claimed. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Runtime unreproducibility is recorded as F-10.

## Verdict

**Partially ready.** The gate chain itself is now correct and fail-closed for isolation, cleanout and off-type: the caller `passedSpec` bypass is gone, `record_isolation` exists, and a missing contract or identity returns `SPECIALTY_PROGRAMME_REQUIRED`. The capped premium and 40¢/bu failed-lot discount reach real cash. But a provider-facing agent cannot express `programmeId`, `distanceM` or the document argument through the advertised schemas, the refuge gate still waives on missing evidence, and IP lots are filtered out of the observation slice because their programme lives under `specialtyIdentity` rather than top-level `programmeId`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `credentials.identityPreserved` exists but misses lots whose programme is under `specialtyIdentity`. |
| 2. Contract and tools | [stage-2-contract-and-tools.md](stage-2-contract-and-tools.md) | Handlers mutate real state; provider schemas omit the arguments they read. |
| 3. Identity gates | [stage-3-identity-gates.md](stage-3-identity-gates.md) | Isolation/cleanout/off-type fail closed; refuge still waives on absence. |
| 4. Premium | [stage-4-premium.md](stage-4-premium.md) | Capped premium reaches real cash; caller price/premium arguments rejected. |
| 5. Failed lot | [stage-5-failed-lot.md](stage-5-failed-lot.md) | 40¢ discount and `IDENTITY_GATES_FAILED` are real; downgrade not persisted. |
| 6. Gate independence | [stage-6-gate-independence.md](stage-6-gate-independence.md) | Three gates can fail independently; refuge and off-type evidence remain caller-attested. |
| 7. Settlement path | [stage-7-settlement-path.md](stage-7-settlement-path.md) | Cash/ledger real; no buyer-standing or delivery penalties. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Artifact scenario never calls a specialty tool; no conforming-vs-failed counterfactual. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes. |

## Cross-cutting facts

- `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:345`) registers sign/document/record_isolation/sample/settle tools; all mutate real state (`:433-487,536-552,666-689,605-622,949-977`). [[lat.md/tool-catalog#Markets and logistics]]
- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:760-810`) composes approved SKU, isolation, cleanout, off-type, refuge and audit into `allMet` (`:809`); isolation fails closed when the required document is present but no distance is recorded (`:776-785`).
- `record_isolation` (`markets-specialty.ts:626-692`) writes `isolationDistanceM` to field/lot identity; `deriveIdentityRecord` (`:250-340`) reads it at `:291-293` without defaulting to the required 50 m. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- `passedSpec` is no longer caller-supplied: `markets-specialty.ts:987` sets `passedSpec = usesPersistedGates && gates?.allMet === true`, and caller arguments `passedSpec`/`ipPremiumCentsPerBu`/`priceCentsPerUnit`/`offTypePct`/`isolationDistanceM` are reported ignored at `:1054-1087`.
- `identityPreservedSettlementCents` (`specialty-contracts.ts:318-337`) pays quantity×price + `ipPremiumCents` when conforming and `failedLotPriceCents` with `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (`:290-307`) when not; the premium is capped at `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`market-sale-paths.ts:199`, applied at `markets-specialty.ts:1070-1075`).
- Provider-facing schemas are generated from `fallbackArgKeysFor(name)` = per-tool keys + `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/registry.ts:240-253`; `src/farmbench/tools/input-schema-fallbacks.ts:346-477`). `sign_specialty_contract`, `file_specialty_document`, `sample_lot` and `record_isolation` have no JSON entry and their handler keys are not in the common set. [[lat.md/tool-domains#Schema fallbacks]]
- `docs/reference/scripted-year-baseline.json:145-173` records `specialty_ip_malting_sale`, but `src/farmbench/runner/scripted.ts:1083-1102` only calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` — no specialty tool. [[lat.md/validity-evidence#Baselines]]

## Probe note

The fixed-seed probe was blocked by shared-mount EIO on random CLI files; no runtime result is reported. All findings rest on source-verified caller chains and the committed artifact.
