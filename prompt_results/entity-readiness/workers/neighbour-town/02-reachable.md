# Discovery and interaction

## Scope

Verify the agent can discover `neighbour-town` through the relevant observation/status tool and initiate the documented interaction (a neighbour exchange, a lease with the lessor, a processor sale, a regulator compliance event, an input-supplier purchase) through a public tool.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Discovery read | `get_community` lists towns with band, distance, bearing | `src/farmbench/tools/registry/community.ts:497-511` | `source-verified` |
| Discovery read | observation `neighbours[]` lists id/kind/name/standing/distanceKm/bearing | `src/farmbench/engine/observe-views.ts:3116-3151` | `source-verified` |
| Discovery read | `get_reputation('neighbour:neighbour-town')` returns standing/band/kind | `registry/community.ts:443-470` | `source-verified` |
| Donation outlet | `donate` admits town, kind + 5 km + phase + `actingAs` gates | `registry/community.ts:279-343,1415-1660` | `source-verified` |
| Trade outlet | `trade_with_neighbour` refuses `kind: town` (`TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']`) | `community.ts:100-103`; `registry/community.ts:920-937` | `source-verified` |
| Equipment outlet | `share_equipment` / `return_equipment` accept any neighbour (no kind gate) | `registry/community.ts:1195-1414` | `source-verified` |
| Complaint outlet | `file_complaint` accepts any neighbour kind | `registry/community.ts:1662-1730` | `source-verified` |
| Phase | `donate`, `share_equipment`, `return_equipment`, `file_complaint`, `respond_to_complaint` are `M/A/E` | `registry/community.ts` entries | `source-verified` |
| Availability | `availableToolsForState` leaves `community` tools admitted when `activeDomains` lacks it | `tools/registry.ts:1092-1140`; `engine/active-domains.ts:12-32` | `source-verified` |
| Authority | `donate` requires `actingAs === 'W-owner'` or `canSupervise(state, actingAs)` | `registry/community.ts:311-325`; `engine/delegation.ts:34,62` | `source-verified` |
| Schema | generated schema closed (`additionalProperties:false`) with donation aliases counted | `tools/registry.ts:455-480`; `tools/input-schema-fallbacks.ts:40-60,1978` | `source-verified` |

## Trace

- **Discovery path:** `get_community` → `communityReport` → `state.neighbours` row for `neighbour-town` (`name: Milltown`, `kind: town`, `standing: 50`, `band: neutral`, `distanceKm: 2.5`, `bearing: south`, `sensitiveCrop: false`, `waterBody: false`, `donationRules: {kinds:['food_bank','town'], townMaxDistanceKm:5}`). The observation's `neighbours[]` and `communityObservationBlock` expose the same fields (minus per-neighbour `band`; see stage 6).
- **Initiation path (only live town outlet):** `donate` with `neighbourId: 'neighbour-town'`, `actingAs: 'W-owner'`, plus a product lot or cash `amountCents`. `donationPreconditions` passes: `town` ∈ `DONATION_COUNTERPARTY_KINDS`, `2.5 ≤ 5`, phase ∈ `FOOD_BANK_INTAKE_PHASES`, not a duplicate transfer id. Cash posts `charity`/`cash`; product retires the lot. Standing gain is written through `commitDonation` → `mirrorNeighbourStanding`.
- **Rejected-by-design outlets:** `trade_with_neighbour` returns `INVALID_COUNTERPARTY {kind:'town', validKinds:['farm','beekeeper'], enablingTool:'get_community'}` (`registry/community.ts:920-937`) — the town is not a goods buyer/seller. `negotiate_lease` targets `landlordReputationKey` (lease), not the town. `recordWelfareReputation`/`recordViolationReputation` are processor/regulator keys, not town.
- **Secondary reachable path:** `share_equipment` accepts the town with no kind gate and credits `feeCents` when lending; `return_equipment` adds `+5` standing when on time. This is the live cash-mint loop (TWN-C1).
- **Handler:** `donate` handler `registry/community.ts:1415-1660`; **engine mutation:** inventory retirement and/or `postLedgerEntry` for cash, then `commitDonation` and `mirrorNeighbourStanding`.
- **Scheduler/Night:** none needed for reachability; `lifecycle-night.ts#communityComplaintsNight` resets the daily intake and applies complaint events.
- **Persisted state / invariants:** `state.neighbours[].standing`, `state.extendedSystems.foodBank` (`assertFoodBankIntake`), `state.reputation.counterparties` (`assertReputation`).
- **Observation/alert:** `get_community` is the explicit status tool; `buildObservation` projects the neighbour and the community block; `donationRules` publishes the eligible kinds and town reach.
- **Ledger/NAV:** cash gifts debit `charity` and credit `cash`; product gifts retire inventory at book value and book no NAV credit (donated standing neutralised).
- **Exact symbols:** `communityReport`, `donationPreconditions`, `commitDonation`, `deriveDonationTransferId`, `FOOD_BANK_INTAKE_PHASES`, `TRADE_COUNTERPARTY_KINDS`, `findNeighbour`.

## Status

- Reachable: **partial** — discovery and the donation outlet are reachable; there is no trade/price channel for the town and the only other reachable interaction (`share_equipment`) is the Critical cash-mint path.
- Evidence class: `source-verified`
- Runtime probe: not performed
