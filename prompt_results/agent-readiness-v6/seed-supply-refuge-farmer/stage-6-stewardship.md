# Stage 6: Stewardship — seed-supply-refuge-farmer

## Stage verdict

Partially functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Stewardship audit + `relicense_seed` registrations | source-verified |
| Reachable | Saved/licensed/germ-tested lot prerequisites | source-verified |
| Executed | `stewardshipAudit`/`postStewardshipFine` settle at Night | source-verified |
| Effective | Planting refusal/fine from persisted lot flags | source-verified |
| Observable | Audit notices published | source-verified |
| Settled | Fine posted once via ledger | source-verified |
| Repeatable | Refuge half of stewardship unactivatable (M-64-2) | source-verified |

## Trace (source-verified)

Saved-seed, trait-licensed, germ-tested and named-lot flags drive `stewardshipAudit`, planting refusal and fines; `postStewardshipFine` posts cash. The refuge half of stewardship cannot activate because no programme document carries `refuge` (M-64-2).

## Positive path

An unlicensed saved-seed lot is refused and fined.

## Negative / guard path

A licensed, germ-tested lot passes; a shortfall refuge is not enforced.

## Exact source symbols

- `engine/specialty-contracts.ts#stewardshipAudit#postStewardshipFine`
- `engine/observe.ts#buildObservation`

## Stage finding

**M-64-2 (Medium):** refuge stewardship cannot trigger.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) M-64-2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`. Historical stage analysis above is retained; no runtime probe was run.
