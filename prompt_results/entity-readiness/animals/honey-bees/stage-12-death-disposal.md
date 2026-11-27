# Stage 12 — Death, disposal and disease failure

**Verdict: Mostly functional.** Dead colonies leave effective hives and cannot settle contracts/honey. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `effectiveHives` excludes population 0 | `src/farmbench/engine/bees.ts:667-681` | source-verified |
| Winter loss applied once per colony-year | `bees.ts:1369-1420` (`winterLossAppliedYearIndex`) | source-verified |
| Toxic/withdrawn honey blocked | `registry-apiary-harvest.ts:56` | source-verified |
| Apiary contract invariants | `invariants-livestock.ts:514`, called `invariants.ts:140` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_bees action=inspect/replace`; no caller can revive a dead colony by label.
- **Handler / engine mutation.** Mortality reduces population to 0; winter settlement removes colonies and charges replacement; contracts referencing dead colonies cannot settle.
- **Night caller.** Apiary night tick and winter settlement.
- **State + invariants.** `population`, `springSurvivors`, `winterLossAppliedYearIndex`; invariants validate.
- **Observation / alert.** Winter-loss and starvation notices.
- **Ledger / NAV.** Replacement cost posted; no receivable for dead colony.
- **Exact source symbols.** `effectiveHives` `bees.ts:667`; `apiaryWinterSurvivors` `calibrated-livestock.ts:326`; `winterLossFraction` `:374`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Rollback: a pollination contract or honey lot attempted after death is refused at source (colony filtering + withdrawal gate); not runtime-probed.
- Varroa peak, queenless loss, winter loss and starvation are persisted failure paths. Pass.
