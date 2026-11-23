# Findings and fixes — forage-seed-byproduct farmer

Severity-ranked findings from a source-verified audit of the narrow hay-RFV / seed / byproduct sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. A fixed-seed `--seed 1` dispatcher probe executed this pass via `./node_modules/.bin/bun` (the mount is intermittent; `bun` is not on `PATH`), producing the verbatim results cited below. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Tested RFV never reaches the priced inventory lot; `sell_forage` always pays flat catalog price. | 3, 4 |
| F-02 | Medium-High | RFV test revalues NAV book value but not sale cash; the test's premium is economically inert. | 3, 7 |
| F-03 | **High** | Seed is buy-only; `seedOrderDepositCents` is cost-side and no tool sells seed. | 5 |
| F-04 | **High** | Byproduct sale is dead code: `priceByproductAgainstRation` has no callers and byproduct ids are rejected. | 6 |
| F-05 | Medium | Forage opportunity advertises `manage_forage` (no sale action); no RFV outcome or enabling `sell_forage` with buyer terms in observation. | 1 |
| F-06 | **Critical** | No fixed-seed driver or published artifact exercises `sell_forage`; the forage/seed/byproduct value flow is unmeasured. | 8 |
| F-07 | Info (works) | Forage storage spoilage, work-order binding, `sell_forage` reachability and real hay cash settlement; caller-supplied prices rejected. | 2, 4, 7 |
| F-08 | Medium | Inventory `valueCents` (RFV-revalued) and cash revenue diverge at hay sale with no reconciliation. | 7 |
| F-09 | Info (limitation) | Fixed-seed probe environment is intermittent (`bun` off `PATH`, 9p `EIO`); reproducible only via absolute bun path. | all |

---

## F-01 — High — tested RFV never reaches the priced inventory lot

- **Evidence:** `sell_forage` reads `const rfv = (lot as { testedRfv?: number }).testedRfv ?? 100` from the `state.inventory` lot (`src/farmbench/tools/registry/markets.ts:1000`) and computes `pricePerKg = catalogPrice * clamp(rfv/100, 0.6, 1.2)` (`:1001-1004`). The engine writes `testedRfv` only onto the provenance `ForageLotRecord` (`src/farmbench/engine/forage.ts:381`) via the nightly lab resolution (`:356-382`); the `hay` inventory lot minted by `baleForage` (`:477-500`) and updated at `:374-380` never receives that field. Probe (seed 1): a lot with no inventory `testedRfv` settled at `priceCentsPerKg:18, revenueCents:1800`; injecting `testedRfv:150` directly on the inventory lot changed it to `22 / 2200` — proving the field-wiring gap. [[lat.md/crops#Forage enterprise]]
- **Effect:** a paid RFV lab test cannot improve the hay sale quote; every tested lot settles at the flat 18 ¢/kg catalog price. The persona's entire "hay priced by tested RFV" edge is inert.
- **Fix:** in `advanceForageNight`'s test resolution (`forage.ts:364-382`), also write `testedRfv: resolved.rfv` onto the matching `state.inventory` lot. Add a seeded integration test asserting a tested lot's revenue exceeds the flat baseline by the RFV factor. Keep the clamp and caller-price rejection unchanged.

## F-02 — Medium-High — RFV reaches NAV book value but not sale cash

- **Evidence:** the lab resolution revalues the held inventory lot's `valueCents` to `held.quantity * (valueCentsPerKg * rfvFactor)` (`forage.ts:369-380`), which feeds NAV through `computeDetailedNav` / `zone-observability.ts:260`. But `sellSpotLot` derives cash from `paidQuantity * priceCentsPerUnit` (`src/farmbench/engine/markets.ts:419-427,479-494`), where `priceCentsPerUnit` is the flat catalog-derived quote. Probe: no cash difference between tested and untested lots (both flat unless the inventory field is injected). [[lat.md/validity#Calibration and performance]]
- **Effect:** the 4,500 ¢ lab test moves only book NAV, never settled cash; an agent optimising RFV sees no revenue return.
- **Fix:** couple F-01 so the same `testedRfv` drives both `valueCents` revaluation and cash quote; add a result field proving the premium landed in `revenueCents`.

## F-03 — High — seed is buy-only with no revenue counterpart

- **Evidence:** `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:274-281`, `SEED_ORDER_DEPOSIT_PCT=0.1` at `:271`) has one production caller, the order result payload at `:841`, and represents a non-refundable cost inside a prepaid purchase. Grep found no seed sale tool: `sell_forage` restricts product to hay/silage (`markets.ts:953-960`), `sell_product` requires catalog category `livestock` (`registry-livestock-sales.ts:172-177`), and crop-sale redirects exclude seed (`markets.ts:1084-1105`). Probe: `sell_forage(seed-corn)` → `VALIDATION_ERROR`, `sell_product(seed-corn)` → `UNKNOWN_ID`. [[lat.md/machinery-labor]] [[lat.md/catalog-domains]]
- **Effect:** seed capital is permanently sunk; the persona cannot recover or monetise seed, and wastes rounds probing nonexistent paths.
- **Fix:** either add a `sell_seed` tool with engine-derived pricing and caller-price rejection, or document the buy-only contract in [[lat.md/tool-catalog]] and return an explicit `NOT_SELLABLE` result with a `redirect` instead of generic `UNKNOWN_ID`.

## F-04 — High — byproduct sale is dead code

- **Evidence:** `priceByproductAgainstRation`, `BYPRODUCT_FEED_VALUE` and `BYPRODUCT_FEEDS` (`src/farmbench/engine/livestock-ration.ts:648-705`) have **no callers** in `src/` or `tests/` (repo-wide grep returns only the definition file). `sellLivestockProduct` requires `product.category === 'livestock'` (`registry-livestock-sales.ts:172-177`), so byproduct/feed ids return `UNKNOWN_ID`. Probe: `sell_product(whey)` → `UNKNOWN_ID {'productId':'whey'}`. [[lat.md/tool-domains]]
- **Effect:** no byproduct inventory or cash path exists; a published pricing helper is unused, satisfying the "helper with no live caller is a defect" rule.
- **Fix:** wire `priceByproductAgainstRation` into a `byproduct` sale branch/tool, add sellable byproduct catalog entries or accepted category, and add a seeded test asserting cash + ledger posting.

## F-05 — Medium — forage opportunity mis-advertises its enabling tool

- **Evidence:** the `forage` profit opportunity is "Mow, bale and sell a forage crop" with `tool: 'manage_forage'` (`src/farmbench/engine/profit-opportunities.ts:48-52`), but `manage_forage` only accepts `schedule`/`test`/`budget`/`status` (`registry-work-order-forage.ts:42-166`). `buildObservation` projects opportunities (`observe.ts:573,1972`) but no RFV outcome or `sell_forage` enabling tool; `sell_forage` has no dedicated fallback schema entry (`input-schema-fallbacks.json`), relying on the global key set. [[lat.md/tool-catalog#Info, compliance, and systems]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an agent following the advertised lever reaches a tool that cannot sell; the RFV result is not surfaced pre-sale with the action that would use it.
- **Fix:** point the opportunity (or a new one) at `sell_forage` when baled lots exist, carry each lot's `testedRfv` + exact sale args into `buildObservation`, and add a dedicated `sell_forage` fallback schema.

## F-06 — Critical — no fixed-seed driver exercises the forage value flow

- **Evidence:** `docs/reference/scripted-year-baseline.json:1-45` is profitable on seeds 1/2/3 but `src/farmbench/runner/scripted.ts` only invokes `sell_spot` (`:604`) and `sell_product` (`:623`); grep finds no `sell_forage`/`manage_forage`. No lifecycle driver or golden artifact measures RFV, seed or byproduct value flow. [[lat.md/validity-evidence#Baselines]] [[lat.md/runner-scripts]]
- **Effect:** the published evidence says nothing about whether this persona's tech tree works; a profitable grain year masks a dead forage/seed/byproduct strategy.
- **Fix:** add a `forage_byproduct` lifecycle driver (mow/rake/bale → test → wait → `sell_forage`) publishing a score band, and a seeded counterfactual asserting RFV-adjusted revenue beats a flat-price control on seed 1. Extend reference verification to the hay sale's cash posting.

## F-07 — Info (verified working, no fix required)

- `FORAGE_STORAGE` spoilage debits real inventory via `advanceForageNight` / `consumeInventoryQuantity` (`forage.ts:68-73,322-354`; `labor-system.ts:549`); bale work orders bind/queue and settle through `applyForageWorkOrderCompletion` (`crop-operations.ts:30,1027`). [[lat.md/tool-domains#Work-order tools]]
- `sell_forage` is registered, phase-safe and generically dispatched (`markets.ts:945`; `registry.ts:63,143`; `dispatcher.ts:881,937`); probe confirmed `registered:true, domain:markets, phase:M/A/E`.
- Hay settlement is a real, balanced mutation: `sellSpotLot` debits cash, reduces inventory and credits `crop_sales` (`engine/markets.ts:427-494`); probe `ok:true, code:OK, revenueCents:1800`.
- Caller-supplied prices are rejected/ignored: probe `priceCentsPerKg:9999` → effective `18`, `callerPriceIgnored:true`; `sellLivestockProduct` similarly rejects `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:104-113,159-171`). [[lat.md/tool-domains#Result codes]]
- Four-phase/365-day clock (1460 ticks) and live nightly forage resolution (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `labor-system.ts:549`). [[lat.md/simulation#Phase clock]]

## F-08 — Medium — RFV-revalued book value and cash revenue diverge at sale

- **Evidence:** `sellSpotLot` reduces `valueCents` by the lot's proportional book value while crediting only the flat catalog cash (`engine/markets.ts:432-444,473-494`); the lab test had revalued that book value by the RFV factor (`forage.ts:374-380`). No RFV reconciliation appears in the sale result (`markets.ts:1016-1026`).
- **Effect:** book and cash legs of the same hay sale disagree, and the agent cannot audit where the tested premium went.
- **Fix:** after F-01/F-02, emit `testedRfv`/`rfvFactor`/`bookValueCents`/`cashRevenueCents` in the result and assert reconciliation in a test.

## F-09 — Info (limitation) — probe environment is intermittent

- **Evidence:** the brief records `EIO reading ".../src/farmbench/core/rng.ts"` and 9p `Input/output error`; `bun` is not on `PATH` (a bare `bun` invocation returned exit 127). This pass succeeded with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe ./node_modules/.bin/bun -e '...'` using `createRun({seed:'1'})` → `createSession` → `invokeTool`; all quoted probe lines are raw output from that run.
- **Effect:** probe results are real but not guaranteed reproducible on a fresh invocation; findings are anchored primarily in source-verified caller chains plus the committed baseline artifact.
- **Fix:** document the absolute-bun probe command in the audit tooling / README so downstream runs can reproduce without relying on `PATH` or a stable mount. No code fix required.

## Recommended fix order

1. **F-01, F-02, F-08** — write `testedRfv` onto the inventory lot and make the RFV factor drive both cash and book value, with a reconciliation in the sale result (the persona's core edge depends on this).
2. **F-06** — add a fixed-seed `forage_byproduct` driver and an RFV-vs-flat counterfactual so the value flow is measured before further tuning.
3. **F-03, F-04** — decide and implement a real seed/byproduct revenue path (or explicitly document buy-only / no-op and return actionable result codes); wire the dead byproduct helper or delete it.
4. **F-05** — surface the correct enabling tool and RFV outcome in observation and close the schema gap so an agent can perceive and act on the sale.
5. **F-09** — pin the reproducible probe command; re-run all probes once the mount is stable to confirm the source-derived findings.
