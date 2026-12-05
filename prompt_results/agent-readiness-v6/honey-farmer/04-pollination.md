# 4 Pollination contracts

Evidence: source-verified.

| Step | Exact source | Behaviour |
|---|---|---|
| Discovery `offers` | `registry-apiary-contracts.ts#pollinationOffers:69` | bloom windows from field stands (`pollinationSensitivity`, GDD projection `:81-145`) or calendar fallback (`:204-217`); `requiredHives = ceil(acres × requiredHivesPerAcre(cropId))` (`bees.ts:647`); fee seeded `calibratedPollinationFeeCentsPerHive × 0.9–1.1` (`:178-185`); `maxHives` = living unreserved colonies (`:171-176`); observation-only when window already started (`:129,198`) |
| Accept `accept_contract` | `:318-537` | stale offer → `STALE_OFFER` + `freshOfferId` (`:332-351`); duplicate year → `DUPLICATE_YEAR` (`:352-364,424-437`); started window → `POLLINATION_WINDOW_ELAPSED` (`:371-385`); `hiveCount` positive integer ≤ maxHives (`:386-399`); colonies = first N living unreserved (`:408-416`), shortfall recorded `coverageShortfall` (`:466-471`); booking deposit `fee × hives × POLLINATION_BOOKING_FEE_SHARE(0.25)` cash/custom_work (`:438-450,490-509`), insufficient cash rejected w/ enablingTool `sell_honey`; apiary seams written to contracted field (`:475-489`) — delivery evidence seam live |
| Cancel `cancel_contract` | `:265-317` | accepted only, before endDay; releases seams; feePolicy none, `cancellationFeeCents:0`; else `POLLINATION_WINDOW_ELAPSED`/`NOT_FOUND` |
| Settlement (Night) | `bees.ts:1646,1696` `settlementKind` delivery vs booking; invariant recompute `invariants-livestock.ts:543-571` | delivered colonies → full fee; zero delivered → 25% booking fee (lat `livestock#Pollination booking-fee fallback`); missed → standing counters in `derivedApiaryBuyerStanding` (`specialty-contracts.ts:104-136`) |
| Coverage value | `effectiveHives:780`, `pollinationFactor:687` (`min(1, effective/(acres×required))`) | consumed by crop completion for contracted field — colonies reserved excluded from own harvest (stage 5 `activePollinationContractColonyIds`) |

`inspect_contracts` returns raw contracts incl. `settlementKind` once Night-settled (`:229-235`) — HNY-05 source-present but not annotated by handler. Verdict: **Pass** source path.
