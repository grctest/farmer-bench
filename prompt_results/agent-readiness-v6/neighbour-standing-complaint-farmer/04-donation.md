# Stage 4 — Donation (retire one lot once, change standing, mint no cash)

**Stage verdict:** **functionally present with a safety gap and a NAV-neutralizer mismatch.** A product gift resolves and consumes one lot, writes a replay-guarded receipt and bounded standing points, is capped daily and reset at Night; a cash gift posts to `charity`. Two defects remain: the consumption gate omits the treatment-withdrawal probe (**NSC-12**, High), and the scoring neutralizer disagrees with the agent-facing report and can turn a gift into a NAV write-down (**NSC-13**, Medium). No runtime probe was run.

## Full trace

| Layer | Current reality | Evidence class |
|---|---|---|
| Public tool / action | `donate` (community, M/A/E, order 87) with product branch (`product`, `quantity`, `lotId`) and cash branch (`amountCents`), each requiring `actingAs`. Description promises sound-lot acceptance, refusal of held/untraceable/residue-failed/unsound lots, bounded intake and NAV-neutral donated standing. | source-verified |
| Exact schema | Generated; `REQUIRED_TOOL_ARGS['donate'] = [['neighbourId','neighbour_id','recipient']]` (`registry.ts:494`); `TOOL_ARG_KEYS_BY_NAME`/`COMMUNITY_COUNTERPARTY_ARG_KEYS` expose `product`, `productId`, `lotId`, `quantity`, `qty`, `amountCents`, `amount`, `actingAs`, `operator*` (`input-schema-fallbacks.ts:46-62,200-206`). | source-verified |
| Registration / availability | `communityToolEntries` order 87 (`registry/community.ts:1384-1612`), no placeholder → M/A/E. | source-verified |
| Handler | `donate.invoke` (`registry/community.ts:1392-1610`): neighbour lookup (1400-1403), product branch resolves lot (1419), checks inventory (1423), derives engine transfer id (1430-1434), `donationPreconditions` (1435-1441, impl 274-338), refused-lot disposal exit (1442-1451), daily cap (1452-1466), safety gate (1467-1481), inventory decrement (1482-1497), `commitDonation(..., +8, ...)` (1498-1506); cash branch posts `charity` debit (1574-1580) and `commitDonation(..., gain, ...)` (1582-1590). | source-verified |
| Engine mutation | `resolveDonationLot` (`community.ts:303-318`) prefers the first lot passing the donation gate. `commitDonation` (`registry/community.ts:347-400`) caps `appliedGain = min(gain, 100 − points)`, writes the receipt, decrements `remainingUnits`, increments `donationStandingPoints[neighbour]`, and calls `mirrorNeighbourStanding` so `get_community` and `get_reputation` move together. Lot quantity/value are reduced proportionally. | source-verified |
| Scheduler / Night caller | `resetFoodBankIntake` (`community.ts:325-341`) is called by `finance/lifecycle-night.ts#communityComplaintsNight:24`; the composer runs it at Night (`finance-system.ts:159`). It resets only `dailyCapUnits`/`remainingUnits`, preserving `donations` and `donationStandingPoints`. | source-verified |
| Persisted state / invariants | `FoodBankIntakeState` (`state/community-state.ts:89-96`), `FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1000` (58), `FOOD_BANK_INTAKE_PHASES = M/A/E` (61-65), `DonationRecord` (72-82). `assertFoodBankIntake` (`invariants-community.ts:75-136`) requires the published cap, `remainingUnits ≤ cap`, ≤10,000 receipts, unique non-empty `transferId`, non-negative gains and 0..100 points; called by `invariants.ts:193`. | source-verified |
| Observation / alert | `get_community` → `communityReport` publishes `donations`, `intake`, `intakeRemainingUnits`, per-neighbour `donatedPoints` and `pricedStanding`, plus `donationRules` (kinds + town distance) (`community.ts:454-547`, `registry/community.ts:492-505`). | source-verified |
| Ledger / NAV settlement | Cash gift: `charity` debit / `cash` credit (1574-1580). Product gift: no cash. `scoring.ts#environmentalQualityBreakdown` (569-653) neutralizes donated standing, but with a different formula from `communityReport` (see NSC-13). `lat.md/scoring.md#NAV and counterfactual evidence` states the bucket is neutralized so a no-cash gift books no NAV credit. | source-verified |
| Exact symbols | `community.ts#resolveDonationLot` 303-318, `#deriveDonationTransferId` 265-271, `#donationOutletDecision` 278-300, `#resetFoodBankIntake` 325-341, `#pricedStandingPoints` 442-451; `registry/community.ts#donate` 1392-1610, `#commitDonation` 347-400, `#donationPreconditions` 274-338; `scoring.ts#environmentalQualityBreakdown` 569-653, `#STANDING_CENTS_PER_POINT` 414. | source-verified |

## Single-shot and cap proof (source-derived)

`deriveDonationTransferId` = `donation-<year>-<day>-<neighbour>-<sourceId>` (`community.ts:265-271`), where `sourceId` is the resolved lot id or `'cash'`; varying quantity/amount cannot mint a second gain. `donationPreconditions` refuses a repeated `transferId` (`registry/community.ts:327-336`) and non-M/A/E phases (321-326), and requires `actingAs` to be the owner or a supervisor (307-320). `commitDonation` caps cumulative donated points at 100 (361, 371). Inventory is reduced by exactly the donated quantity (1482-1497). Night reset preserves history (325-341). These are source-derived guards, **not** runtime observations.

## Gates

| Gate | Result | Notes |
|---|---|---|
| Exposed | PASS | `donate` is provider-visible with neighbour/product/lot/amount/actingAs keys. |
| Reachable | PASS | Food bank and town exist at opening; cash donation works day 1, product donation after harvest. |
| Executed | **FAIL (partial)** | Consumes a lot once, but a withdrawal-active lot passes the gate (NSC-12). |
| Effective | **FAIL (partial)** | Standing gain is bounded and persisted, but NAV prices it with a different neutralizer (NSC-13). |
| Observable and recoverable | PASS | `get_community` discloses donated points, intake, receipts and priced standing; cap refusals name `end_day`. |
| Settled and durable | PASS | Receipts/points survive Night reset and snapshot reload; no cash mint on product gifts. |
| Repeatable and economical | PASS | Engine-derived transfer id and 100-point cap prevent duplicate credit. |

## Evidence matrix

| Claim | Source symbol / location | Class | Verdict |
|---|---|---|---|
| One lot retired once with replay-safe id | `community.ts#deriveDonationTransferId`, `registry/community.ts#commitDonation`, `#donationPreconditions` | source-verified | confirmed |
| Standing changes without cash | `registry/community.ts#commitDonation` 385-399 | source-verified | confirmed |
| NAV gift is neutral | `scoring.ts:646-649` vs `community.ts#pricedStandingPoints` 442-451 | source-verified | **not confirmed — NSC-13** |
| Sound-lot gate reused by donation | `community.ts#donationOutletDecision` 290-292, `registry/community.ts:1467-1470` | source-verified | present but **withdrawal probe missing — NSC-12** |
| Nightly reset preserves receipts/points | `community.ts#resetFoodBankIntake`, `finance/lifecycle-night.ts:24` | source-verified | confirmed |
| Runtime donation receipt on seed 3 | — | runtime-probed | **not re-probed** |
