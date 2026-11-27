# Stage 6: Stewardship — seed-supply-refuge-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine and stewardship audit settlement.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Identity gates | `specialtyIdentityGates` checks approved SKU, isolation, cleanout, off-type, refuge and audit | source-verified |
| Trait licensing | Saved/unlicensed trait seed is refused at sale/planting gates with specific codes | source-verified |
| Relicensing | `relicense_seed` is a registered tool that posts a fee and stamps the lot/herd identity | source-verified |
| Audit settlement | `stewardshipAudit` and `postStewardshipFine` settle seeded failures; fees derive from state | source-verified |
| Named lots | Inventory lots carry ids and optional `specialtyIdentity` | source-verified |
| Refuge seam | `refuge_record` is recognised by identity gates, but no programme publishes the document (**M-64-2**) | source-verified |
| Invariants | `assertAdvancedSystemsState` bounds advanced-system records | source-verified |
| Ledger / NAV | Fines/fees post once and appear in obligations/cash | source-verified |

## Positive path

A licensed, named seed lot with a clean audit passes identity gates; an unlicensed saved seed lot is refused with a clear enabling tool.

## Negative / guard path

The refuge portion of stewardship cannot be exercised in standard play because the requirement source is empty.

## Exact source citations

- src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates#stewardshipAudit#postStewardshipFine#REFUGE_REQUIRED_PCT
- src/farmbench/tools/registry/documents.ts#relicense_seed
- src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-64-2 (Medium):** the refuge branch of stewardship is inert.
