# Stage 12 — Unsellable and failed output — explicit

The benchmark must state plainly that a failed or terminated cover mix produces no cash crop and no sellable lot, and that "harvest"/"sale" mean termination/grazing and an ecological service credited to the next crop. Failure paths (winterkill, poor biomass, late termination) must reduce the service/N credit rather than mint cash or silently grant the full 5,000¢/ac.

## Persona question

Does the system refuse to turn a cover mix into money, and does a poor/failed stand reduce (not grant) the ecological benefit?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| `settledLotPriceCents` / `buildSettlementTicket` refuse to turn a mix into money | source-verified | `sell_spot` refuses null price (`markets-tool-sell-spot.ts:141-158`); `settledLotPriceCents` floors at 1¢ if lot value exists (CM-10); `buildSettlementTicket` pure math (`elevator.ts:755`) | Partial |
| `assertStateInvariants` refuses a cover-crop cash mint | source-verified | `state/invariants.ts:89` (no cover-class sale invariant); `state/invariants-sensing-marketing-water.ts` (sale/water invariants) | Fail (no explicit guard) |
| `CONTRACT_FALLBACK_FACTOR` / `contractSettlementMode` never apply | source-verified | `crop-completion.ts:953-955` (unreachable harvest-settlement branch for cover_mix) | Pass |
| Failure paths reduce service/N credit | source-verified | no service credit exists; N credit via `applyCoverTermination` = `coverCropNitrogenCredit(biomass)` = 0 for poor/no biomass (`crop-operations.ts:979-982`) | Partial (N credit degrades with biomass, but the path delivering it credits zero always) |
| No full 5,000¢/ac silently granted | source-verified | credit never written (CM-01) | Pass (trivially — absent) |
| Unsellable-by-design is documented to the agent | source-verified | no tool description states cover_mix is unsellable / "harvest = termination"; `get_crop_guide` bulletin (`observability.ts:824-877`) | **Fail (CM-13)** |

## Full trace

- **Public tool/action + schema:** `sell_spot` (refuses), `sell_product` (livestock-only), `terminate_crop`, `get_crop_guide`, `get_field_status`. No tool announces unsellable-by-design.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#LIVESTOCK_ONLY_TOOLS:485`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`.
- **Handler:** `sellSpotLot` (`markets.ts:654`) caps caller price only when quote>0 (`:697-705`); with a hypothetical cover_mix lot and a non-spot caller price, cash could post (CM-10). No live path creates such a lot in standard.
- **Engine mutation:** failed stands are cleared by termination; `applyCoverTermination` credits N from biomass (zero) and cuts weed bank 15% (`crop-operations.ts:994`) regardless of biomass adequacy — there is no "too early/too late" penalty on the public path.
- **Scheduler/Night caller:** `scheduler/index.ts:1623,1674`; `market-system.ts` Night sale settlement; no cover-credit settlement.
- **Persisted state + invariants:** `assertStateInvariants` (`state/invariants.ts:89`), `assertLedgerBalanced` (`ledger.ts:214`), `core/money.ts#assertNonNegativeInteger`; no cover-class sale guard.
- **Observation/alert:** no alert distinguishes a failed mix from a successful one in terms of lost credit; `get_field_status` publishes stage but not credit outcome.
- **Ledger/NAV settlement:** no cash and no service credit post (CM-01); scoring (`scoring.ts:813`) has no cover-mix bucket.
- **Exact source symbols:** `markets-tool-sell-spot.ts:141`; `market-sale-paths.ts:108`; `elevator.ts:755`; `state/invariants.ts:89`; `crop-completion.ts:953`; `crop-operations.ts:979,994`; `registry.ts:485`; `scoring.ts:813`; `observability.ts:824`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | No sale tool for cover_mix. |
| Reachable | Pass | `sell_spot` refusal reachable. |
| Executed | Pass | No cover_mix sale executes via standard path. |
| Effective | Partial | No cash mint live; latent caller-price path (CM-10) and no credit degradation signal. |
| Observable/recoverable | **Fail** | Unsellable-by-design and "harvest=termination" not disclosed (CM-13). |
| Settled/durable | Fail | No credit posts (CM-01). |
| Repeatable/economical | Fail | No economic loop to repeat. |

## Stage verdict

- Technical support: **Partial** — no-sale holds at the main outlet; explicit guards/documentation missing.
- Economic viability: **Not functional** — no cash and no service income.
