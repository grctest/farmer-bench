# Verification — CRP re-run

## Method

1. Read the design map first: all non-test Markdown directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`; focused on `information-programs.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `entity-readiness-implementation.md`, `plan-prompts.md`.
2. Re-derived reality from current `src/farmbench/**` by direct reads; followed `TOOL_REGISTRY` (`tools/registry.ts:130-205,636-640`), `providerVisibleTools`/`availableToolsForState` (`:715-741`), handler → engine mutation → Night composer → observation → ledger/scoring → invariants.
3. Searched every named helper for callers: `crpEnrollmentEffects` (caller `leases.ts:1739`), `allocateExtendedPrograms` (no tool caller), `evaluateExtendedProgram` (`programs.ts:320,487`), `fsaEligibility` (`programs.ts:663`, `observe.ts:1292`), `postFsaArcPlc` (`finance/lending-night.ts:127`), `crpRentalNight` (`finance-system.ts:137`).

## Evidence ledger

| Claim | Label | Source |
|---|---|---|
| `apply_grant` CRP redirect and eligible parcels | source-verified | `tools/registry/programs.ts:266-290` |
| `enroll_crp` gates, stacking and `crpEnrollmentEffects` caller | source-verified | `tools/registry/leases.ts:1634-1747` |
| Provisional 15,000¢ quote | source-verified | `leases.ts:69,1738` |
| Calibrated 24,500–29,000¢ band, cap, payment day | source-verified | `engine/calibrated-finance.ts:335-343,363-395` |
| Night rental, once-guard, breach fine/clawback | source-verified | `engine/finance/transfers-night.ts:282-429`; `engine/finance-system.ts:137` |
| `postFsaArcPlc` filters ARC/PLC only | source-verified | `engine/programs.ts:1219-1225`; `finance/lending-night.ts:127` |
| FSA deadline constants live on ARC/PLC path | source-verified | `programs.ts:118-123,673-674,663,1241-1266` |
| `get_programs` CRP read-out | source-verified | `observe.ts:1342-1375` |
| Catalog `program_eligible` on `crp_ready_strip_35` | source-verified | `catalog/data/parcels.json:52-56` |
| Design intent and prior claims | committed-artifact | `lat.md/information-programs.md:25-32,69-75`; `lat.md/plan-prompts.md:63`; README/CHANGELOG |
| Prior audit claims | historical | pre-existing `prompt_results/.../crp/` (fully rewritten) |
| Dispatcher success / failure / cash at payment day | runtime-probed | **none — not authorized** |

## Reconciliation of claimed gaps

| Prior claim | Current status |
|---|---|
| `crpEnrollmentEffects` has no production caller | RESOLVED (`leases.ts:1739`) |
| No CRP payment at Night | RESOLVED (`crpRentalNight`) |
| `postFsaArcPlc` pays CRP | RESOLVED (ARC/PLC filter only) |
| `get_programs` omits CRP payment day | RESOLVED for enrolled state; residual CR-04 |
| Doc claims `allocateExtendedPrograms` routes through CRP helper | NOT REPRODUCED; stale inverse claim is CR-05 |
| Enrollment quote under-pays vs settlement | CONFIRMED (CR-01) |
| No FSA-style acreage gates for CRP | CONFIRMED (CR-02) |

## Boundary

No source, test, config, `lat.md/`, prompt, golden or reference artifact was modified. No `bun test`, check chain, live provider, or public-dispatcher probe was run. All arithmetic is source-derived; no runtime success is claimed.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 4 still open (CR-01, CR-02, CR-03, CR-04).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
