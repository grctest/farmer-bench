# Stage 6: Stewardship — seed-supply and refuge farmer

## Stage verdict

Partially functional (source-verified); refuge-dependent governance unreachable (M-64-2).

## Scope

`savedSeed`, `traitLicensed`, `germTested`, named seed lots, `relicense_seed`, planting refusal/fine and stewardship audit settlement.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `relicense_seed` and stewardship reads are registrations | source-verified |
| Reachable | Trait-licensed seed seam and audit schedule | source-verified |
| Executed | `stewardshipAudit`/`postStewardshipFine` are live | source-verified |
| Effective | Refusal/fine mechanisms work when a programme attaches; refuge-specific governance cannot attach | source-verified |
| Observable | Audit notices and lot status published | source-verified |
| Settled | Fine/ledger posts | source-verified |
| Repeatable | Unique lot ids; repeat audit cycles | source-verified |

## Positive path

An unlicensed saved-seed lot is refused at planting and a stewardship fine posts.

## Negative / guard path

Ordinary non-licensed seed is unconstrained. **M-64-2:** no refuge programme document exists, so refuge stewardship is inert.

## Exact source citations

- src/farmbench/engine/specialty-contracts.ts#stewardshipAudit#postStewardshipFine#REFUGE_REQUIRED_PCT
- src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre
- src/farmbench/tools/registry/inputs.ts#inputsToolEntries (relicense_seed)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
