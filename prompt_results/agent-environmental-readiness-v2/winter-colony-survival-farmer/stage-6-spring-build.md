# Stage 6 — Spring build (winter-colony-survival)

**Intent.** Do surviving colonies drive honey flow and pollination contracts in spring?

**Source-verified chain.** Survivors are written back to `state.apiary` with `springSurvivors` (`bees.ts:1413-1417`). `effectiveHives` (`bees.ts:667-681`) counts only live, healthy colonies and is used by agronomy for on-farm pollination (`agronomy.ts:807`) and by `pollinationFactor` (`bees.ts:574-599`). `rentedHivesForField` (`bees.ts:689-715`) counts contracted colonies seamed to a field; `activePollinationContractColonyIds` (`:635`) excludes dead/removed colonies because their seams are dropped on loss (`bees.ts:1665-1671`). Honey flow in `updateColony` (`bees.ts:1100-1124`) requires `population > 0` implicitly through the population/10000 factor and queenright status; `deriveSplitReady` (`:252-260`) gates spring splits on population, stores and withdrawal. `manage_bees action:split` creates daughter colonies through `apiary-gates.ts#allocateColonyId` with a high-water mark.

**Verdict:** survivor count propagates to nectar, pollination service and split readiness; no dead end. Caveat: `springSurvivors` is a count on each surviving entry, not a separate roster, so downstream code reads live colonies rather than the number — correct for honey, advisory for reporting.
