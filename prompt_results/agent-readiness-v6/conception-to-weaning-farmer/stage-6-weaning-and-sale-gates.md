# Stage 6 — Weaning and sale gates

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState` (must buy a breeding herd), horizon 365 days. Evidence
class: **source-verified**; no runtime probe.

## Scope

`manage_livestock action=wean` / `wean_calves` records eligible young head from
persisted age/weight truth; verify newborn ageing and
`growth_curve`/weight reach a saleable state; exercise
`manage_livestock action=sell`, `sell_product`, and `send_to_processing`;
prove all outlets enforce identical standstill, quarantine, withdrawal,
movement-certificate, deadstock, head-count and price-authority gates before
cash posts.

## Evidence matrix — weaning

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|
| Wean action | `manage_livestock action=wean` / `wean_calves` (`headCount`/`head`, ignored `daysSinceBirth`/`weightKg`) | present only in `FOLLOWUP_ACTION_HANDLERS`; **absent from `MANAGE_LIVESTOCK_ACTIONS` and from the tool description** | `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` | validates species → `weanedSaleProductId` → `weanEligibility` → caps by `live head - weanedHead` → sets `weanedHead`, computes `weanedHeadPremiumCents` | `herd.weanedHead`; **no invariant bounds `weanedHead`** | response `weanedHead`, `premiumCents`, `saleProductId`; no alert | source-verified (**F-02**, **F-10**) |
| Age/weight source | `weanFollowup` reads `herd.daysSinceBirth ?? 0` and `herd.avgWeightKg ?? weightAtAgeKg(species, ageDays)` | same | same | `weanEligibility`: species gate, `ageDays >= WEAN_MIN_AGE_DAYS[species]` (beef/dairy 180, sheep 90, swine 21), `weightKg >= 0.35 * weanWeightKg` | — | `WEAN_NOT_READY` payload carries `minAgeDays`, `minWeightKg`, `reason` | **source-verified (F-01)** |
| Newborn ageing after unassisted calving | — | — | — | `advanceHerdGestation` returns no `daysSinceBirth`; `advanceHerdForTick` computes `daysSinceCalving` from `colostrum.lastBirth*` but only ensures `newbornHead`; `nextDaysSinceBirth` can't set a missing field. Manual `parturition`/`assist_birth` do set `daysSinceBirth: 0`. | — | after unassisted Night calving, `daysSinceBirth` stays undefined (standard purchased beef/dairy/sheep herd) or the dam's mature age | — | **source-verified (F-01, Critical)** |
| Process-livestock wean gate | `process_livestock` → weaned product | `src/farmbench/tools/registry/animal-care.ts` order 92.5 | `processLivestock` in `animal-care.ts` | before removing head: `isWeanedSaleProduct` → `ageDays = herd.daysSinceBirth ?? (avgWeightKg ? ageFromWeightDays(...) : 0)` → `weanEligibility`; refuses `WEAN_NOT_READY` | no mutation on refusal | response `WEAN_NOT_READY` | source-verified (same F-01 path, with a weight-derived fallback) |
| Weaned premium | `weanFollowup` + `process_livestock` | — | — | `weanedHeadPremiumCents = round(curve.weanWeightKg * head * 20)` cents → beef 5000c, dairy 3600c, sheep 500c, piglet 140c; `totalWeanedHeadPremiumCents` counts herd premium + lot premium once; `weanedHerdNavCents` caps live weaned head at current head | `herd.weanedHead` / lot `weanedPremiumCents`; `assertInventorySeams` validates lot premium non-negative integer | `wrong` age can mint premium early/never (F-01) | source-verified |

## Evidence matrix — sale gates

| Outlet | Schema | Handler | Gate | Gate codes / order | Observed result | Evidence |
|---|---|---|---|---|---|---|
| Live-head cull/auction (`manage_livestock action=sell`) | order 81 | `registry-livestock.ts#sellLivestock` → `liveHeadSaleGateBlock` | `livestockSaleGate` with `allowImmatureLiveSale: true` | clinical sick → working-animal → standstill → quarantine → material-vector → zone → withdrawal → deadstock → certificate → (broiler maturity bypassed) | caller prices (`priceCentsPerHead`/`priceCentsPerKg`) ignored; terms (commission/shrink) ignored; head integer validated; cash posted after gate | source-verified |
| `sell_product` livestock products | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` order 52 | `sellLivestockProduct` → `livestockProductGateBlock` → per-herd `livestockSaleGate` | same gate, plus `milkHoldStatus` for milk and honey trade block | same codes; caller price keys rejected (`INVALID_SALE`) before any write | head-removal only when product matches species cull product; `send_to_processing` separate | source-verified |
| `send_to_processing` carcass delivery | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` order 66 | inline invoke | validates `headCount` integer >0, pickup day/year, herd species/head; calls `livestockSaleGate`; then processor slot capacity, weight gate, price engine-derived | same gate codes; caller weight/price not trusted | `head` alias described but unread (**F-07**) | source-verified |
| `process_livestock` | `registry/animal-care.ts` | `processLivestock` | `livestockSaleGate` + `weanEligibility` for weaned products + slaughter grades default from state | same gate | no cash before gate | source-verified |
| `manage_livestock action=auction` | depth handler | `manageLivestockDepth` | `livestockSaleGate` with `allowImmatureLiveSale: true` | same gate; book value from state | caller reserve/commission ignored | source-verified |
| `manage_livestock action=depopulate` | followups | `depopulateFollowup` | requires explicit positive `head` or `all:true`; no sale gate (terminal) | — | movement + write-off; non-destructive on refusal | source-verified |
| Movement certificate | `manage_livestock action=movement` | `movementFollowup` → `issueMovementCertificate` | blocks under standstill; `certificateForHerd` runs in the gate | `CERTIFICATE_REQUIRED` if movements exist with no certificate; `STANDSTILL_BLOCK` | — | source-verified |

The gate checks run **before** any head, inventory, or cash mutation in all
outlets; the same `livestockSaleGate` function is the single authority. Price
authority is engine-owned in all four live outlets.

## Functional gates

| Gate | Result |
|---|---|
| Exposed | Sale outlets yes; **wean action not advertised** (F-02); provider schema includes `headCount` |
| Reachable | Wean gate **not reachable** for a standard purchased beef/dairy/sheep herd after an unassisted Night calving (age 0/mature, F-01). Sale outlets reachable |
| Executed | Sale handlers executed; wean handler reachable only by guessing `action=wean` |
| Effective | Sale gates effective; weaned head/premium ineffective when gate refuses (F-01) |
| Observable and recoverable | Gate rejections carry specific codes and `enablingTool`; no wean alert/hint; F-07 head alias |
| Settled and durable | sale settlement uses `removeHeadAndValue` and balanced ledger; weaned premium moves herd→lot once; `assertInventorySeams` |
| Repeatable and economical | sale outlets reusable; repeated wean is capped by `weanedHead`; price authority prevents minting |

## Key finding (details in findings-and-fixes.md)

**F-01 Critical — young-stock age broken after unassisted Night calving.**
The tick stores the birth date on `colostrum.lastBirthYearIndex/lastBirthDay`
and uses `daysSinceCalving` internally, but `weanFollowup`, `process_livestock`
(after the weight fallback), `growth_curve` and `breedLivestock`'s rebreeding
wait still read `HerdState.daysSinceBirth`. For a standard purchased
`beef_cow_calf`/`dairy_cow`/`sheep` herd, the catalog supplies no
`purchase_age_days`/`adult`, so `daysSinceBirth` is undefined; growth keeps it
undefined; `weanFollowup` uses `?? 0` → permanently `WEAN_NOT_READY`. This
blocks the persona's weaned-saleable-head path unless the agent uses
`assist_birth` (which sets `daysSinceBirth: 0`) or buys with a forged age
impossible through the public schema.
