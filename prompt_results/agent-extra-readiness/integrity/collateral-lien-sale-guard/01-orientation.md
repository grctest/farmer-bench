# Stage 1 — Orientation

The agent should see which assets are pledged, their lien status, and live covenant state before it acts; this stage checks what the two live read surfaces actually expose.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` states that "a pledged asset cannot be sold until a released lien is recorded" and lists `recordCollateralPledge`, `recordLienRelease` and `lienSaleGuard` as the governing authorities. `lat.md/land-water.md#Leases` lists owned-land equity as pledgeable collateral.

## Source-verified reads

- `get_lender_status` is registered at `src/farmbench/tools/registry/finance.ts:1029` and dispatched through the normal tool registry. Its entire `data` object is built at `:1136-1175`: `borrowingBaseCents`, `covenantBreached`, `covenants`, `covenantInputs`, `navCents`, `reviewWindowOpen`, `package`, `filedDocuments`, `lineLimit`, `persistedLineLimitCents`, `persistedSpreadPts`, `lenderIdentity`, `rollover`, `standingBand`, `rating`, `whatIf`, `termLoans`. **No pledge id, `hasLienRelease`, payoff status, or enforcement-window field.**
- `src/farmbench/engine/observe.ts#buildObservation` contains no occurrence of `pledge`, `lien`, `collateral`, or `covenant` (repository grep over `observe.ts` returned no matches), so even the ambient provider prompt cannot warn the agent.
- `state.programsState.applications` *does* carry `collateral_pledge:<id>` (`lender.ts:425`), `lien_release:<id>` (`:431`) and `lender_payoff:<id>` (`:434`), but the agent can only see them if it reads raw state, which the tool surface does not offer.

## Consequence

The guard is live and the status tool is live, but the agent's only evidence of a pledge is the one-shot `pledge_collateral` result (`finance-credit.ts:735-745`) or a `SALE_REQUIRES_LIEN_RELEASE` rejection after the fact. Orientation is effectively blind; no fix is possible without the read-side change in F1.
