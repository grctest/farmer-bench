# Stage 11 - Failure modes and recovery

**Prompt claim.** Force each guard: insufficient cash or capacity, wrong crop, caller-forged grade/price, warm or skipped cool, bouquet without input bunches, over-capacity batch, failed line, stale shelf life and rejected cull sale. Verify each rejection is specific and non-destructive with a disclosed next enabling tool; confirm no path mints cash, duplicates a batch, upgrades a cull or strands bunches.

**Stage verdict: Partial.**

## Evidence matrix

| Failure | Source path | Code | Non-destructive | Recoverable |
|---|---|---|---|---|
| Wrong crop at the bench | `postharvest.ts:483-485` | `NON_ORNAMENTAL_LOT` | yes | use a flower lot |
| Unsupported unit | `:445-452`, `:505-520` | `INVALID_UNIT` | yes | use a bunch/weight lot |
| Capacity exhausted | `:493-520` | `CAPACITY_EXCEEDED` | yes | next day |
| Insufficient cash | `:521-526` | `INSUFFICIENT_FUNDS` | yes | borrow/sell |
| Repeat build | `:366-369` | `ALREADY_INSTALLED` | yes | use the owned line |
| Eight-line cap | `:367-369` | `RECORD_CAP_EXCEEDED` | yes | by design |
| Failed line | `:441-444` (`conditionPct <= 0`) | `UNKNOWN_ID` | yes | unreachable while condition never wears (FG-11) |
| Caller-forged grade | no grade argument is read; direct echoes it (`market-channels.ts:920-930`) | `OK` + ignored | yes | none |
| Caller-forged price | same | `OK` + ignored | yes | none |
| Warm or skipped cool | `flowerCoolingGate` at `sell_direct` (`market-channels.ts:790-800`), `infrastructure-assets.ts:435-481` | `COOLING_REQUIRED` with `build_structure`/`repair_structure` | yes | build/repair cooler; the bench itself does not require cooling |
| Bouquet without input bunches | `value-added-processing.ts:731-737`, `:865-867` | `UNKNOWN_ID` / `INVALID_QUANTITY` / `NO_PROVENANCE` | yes | acquire a bunch lot |
| Over-capacity value-added batch | `:783-798` | `CAPACITY_EXCEEDED` | yes | next day |
| Stale shelf life at direct | `gradedLotSaleGate` (`:444-470`); `finishedGoodSaleGate` (`:533-548`) | `EXPIRED_PRODUCT` | yes | dispose |
| Stale shelf life at spot/elevator | no gate (PH-01/FG-08) | `OK` - sold | **no** | not recoverable |
| Expired graded lot into bouquet | no gate (`:735-758`) | `OK` - laundered | **no** | not recoverable (FG-03) |
| Rejected cull sale | `direct-channels.ts:63-80` | `UNACCEPTED_GRADE` | yes | cull/disposal outlet |
| Cull through the bench | accepted (`postharvest.ts:483-520`) | `OK` - premium on a cull | partially | not refused at intake (FG-02) |
| Duplicate bench pass | no once-key (`:565-578`) | `OK` - second graded lot | partially | FG-12 |
| Oversized direct quantity | `market-channels.ts:601-607`, `markets.ts:1009-1011` | `HARNESS_ERROR` | state unchanged | retry smaller (FG-10) |
| Spoiled first lot at `sell_product` | `markets.ts:179-180`, gate `:228` | `EXPIRED_PRODUCT` | yes | dispose; no lot selector (FG-10) |
| No cash mints | every rejection returns the original state (`crop-animal-expansion.ts:93-103`, `:126-133`; `tools/registry/value-added-processing.ts:101-104`, `:139-141`) | - | yes | - |

## Trace

Every engine rejection is a typed `{ok:false, code}` and the tool returns the original state, so no rejection mints cash or lots. The escapes are intake-side: an expired graded lot is accepted by the bouquet processor, a cull is accepted by the bench, and an oversized direct sale throws instead of rejecting.

## Findings

- FG-02 (High): cull accepted and not graded.
- FG-03 (High): expired graded lot accepted.
- FG-08 (Medium): expiry not enforced at spot/elevator.
- FG-10 (Medium): oversized direct sale -> `HARNESS_ERROR`; `sell_product` first-lot blocking.
- FG-12 (Low): no idempotency key.
