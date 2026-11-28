# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. FP-04 limits named disease state.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 0.005/day mortality reduces sellable stock, never cash | `animal-enterprises.ts:524-529`, `sellFish` `:1047` | source-verified |
| Disposal carries real cost | `animal-enterprises.ts:558` | source-verified |
| Ledger rejects receivable for dead fish | `state/invariants.ts:104`, `sellFish` | source-verified |
| Water-quality collapse/drought produces durable observable loss reaching grade/weight/sale | `animal-enterprises.ts:504-529`, `:819-838` | source-verified |

## Full trace

- **Public tool/schema:** pond status; `harvest_fish_pond`/`sell_fish` guarded by sale gate.
- **Registration/availability:** requires live fish lot; no caller health label.
- **Handler:** mortality reduces survival (`:524-529`); disposal cost posted (`:558`); rollback on post-mortality sale (source guard).
- **Engine mutation:** stock reduced; no receivable for dead fish.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** survival/health; `state/invariants.ts:104`.
- **Observation/alert:** mortality notices in `buildObservation`.
- **Ledger/NAV:** disposal cost once; dead fish excluded from NAV.
- **Exact symbols:** `advanceAquacultureNight` `animal-enterprises.ts:453`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Mortality reduces sellable stock (pass). Disposal cost real (pass). Rollback on post-event sale (pass). No named disease state (FP-04).
