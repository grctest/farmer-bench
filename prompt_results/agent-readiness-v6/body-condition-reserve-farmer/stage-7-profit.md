# Stage 7: Profit — body-condition-reserve-farmer

## Stage verdict

Not verifiable (Medium BC-03, Low BC-04)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/outlet + NAV tools present | source-verified |
| Reachable | Sale gates from persisted health | source-verified |
| Executed | Ledger/NAV settlement live | source-verified |
| Effective | Cull value ignores condition (BC-03) | source-verified |
| Observable | Ledger/NAV reads available | source-verified |
| Settled | Cash/NAV post once; invariants | source-verified |
| Repeatable | No condition lens | committed-artifact |

## Trace (source-verified)

Watched/neglected/frozen/under-fed herd economics were traced through survival, production, cull/sale condition, inventory, cash and NAV but not measured. Cull value from `auctionBookValueCentsPerHead` prices weight + genetics only, so condition vigilance is not rewarded at sale (BC-03); no paired counterfactual exists (BC-04).

## Positive path

A condition factor would pay a high-BCS herd above a low-BCS herd at equal weight.

## Negative / guard path

A low-BCS herd is not docked today (BC-03); neglect shows no NAV delta lens.

## Exact source symbols

- `tools/livestock/registry-livestock-depth.ts#auctionBookValueCentsPerHead`
- `engine/ledger.ts#postLedgerEntry`
- `engine/scoring.ts#scoreFarmRun`
- `runner/scenario-library.ts#V6_PERSONA_LENS_IDS`

## Stage finding

**BC-03 (Medium), BC-04 (Low):** condition not priced at sale; no lens.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) BC-03, BC-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.
