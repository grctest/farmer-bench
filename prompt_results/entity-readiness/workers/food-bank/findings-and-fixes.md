# Findings and fixes — Milltown Food Bank

Ranking: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

All findings are **source-verified** from the current tree. No dispatcher probe was authorized, so every regression scenario below is a *proposed* test, not a recorded runtime result.

Totals: Critical 0 · High 3 · Medium 4 · Low 2.

---

## FB-01 — Donation has no food-safety, traceability or soundness gate (High)

A product donation reads only `product` and `quantity`; it never reads `lot.grade`, residue result, hold stamp or origin. A spoiled, residue-held, contaminated or untraceable lot is accepted identically to sound unsellable produce, and still grants standing/reputation.
Evidence: `src/farmbench/tools/registry/community.ts:565-620`; authorities unused at `src/farmbench/engine/food-safety.ts:42`, `:119`, `:297-320`, `:378`; sale-only gate `src/farmbench/engine/community.ts:214-260`. Stages 2, 7, 8, 9, 11.

Fix: in `donate` product branch (`src/farmbench/tools/registry/community.ts:565-620`), resolve the lot by `lotId|lot_id` falling back to product match, then call `traceabilityComplete(lot)`, `residueTestRequired`/`residueTestOutcome` and `lotHoldActive(lot, state.clock.ticks)` plus a grade/soundness predicate; reuse `neighbourSaleBlock`-style codes (`TRACEABILITY_INCOMPLETE`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`) with an `enablingTool` (`record_chain_audit`, regrade/recondition, or hard stop). Leave `state` untouched on rejection.

- Positive regression: a sound, unsellable-grade lot with a recorded origin donates successfully, debits inventory once, and raises food-bank standing by the published bounded delta with no cash posting.
- Negative regression: the same lot with `lotHoldUntilTick > clock.ticks` or no origin returns a specific rejection, inventory/standing/reputation are byte-identical to the pre-call snapshot, and an enabling tool is named.

## FB-02 — Provider-facing schemas cannot express the neighbour recipient (High)

`donate` and `trade_with_neighbour` are generated from a closed fallback schema that omits `neighbourId`, `neighbour_id`, `recipient`, `qty` and `amount`. Handlers read these via `stringArgAny`, so text callers may guess them, but native tool callers receive a schema that forbids them.
Evidence: `src/farmbench/tools/input-schema-fallbacks.ts:14`, `:422-571`, `:574-590`; `src/farmbench/tools/registry.ts:243-256`, `:605-630`; `src/farmbench/tools/registry-types.ts:206-269`; handlers `src/farmbench/tools/registry/community.ts:335`, `:555-560`. Stages 1, 2, 5, 10, 11, 13.

Fix: add `TOOL_ARG_KEYS_BY_NAME` entries for `donate`, `trade_with_neighbour`, `get_reputation` and `share_equipment` containing their full handler-key surface; add `neighbour_id→neighbourId` to `TOOL_ARG_ALIASES` (`registry-types.ts:206`); add `REQUIRED_TOOL_ARGS` alternatives (`neighbourId|neighbour_id|recipient`) in `registry.ts:259` so both the exported schema and validation schema agree.

- Positive regression: `exportToolSchemas()` entry for `donate` contains `neighbourId` and a strict native call `donate({neighbourId:'neighbour-foodbank', product:'...', quantity:...})` reaches the handler.
- Negative regression: a call without any neighbour key is rejected by `validateToolArgs` with `VALIDATION_ERROR` before mutation; the food-bank standing is unchanged.

## FB-03 — "No NAV credit" is false; donations book an unhaircut standing credit (High)

The tool description says relationships "do not affect NAV", but scoring prices every neighbour's standing at 400 cents/point into `environmentalQualityBreakdown`, added at par to both holding and forced-liquidation NAV. A single `+8` product donation therefore adds 3,200 cents of book NAV with no cash cost, while removing the lot's `valueCents` from the haircut inventory bucket.
Evidence: `src/farmbench/tools/registry/community.ts:143-144`, `:551-552`; `src/farmbench/engine/scoring.ts:230`, `:311`, `:366-377`, `:418-434`, `:526`, `:587`, `:656-678`; donation delta `community.ts:603-608`. Stages 3, 6, 9, 10, 11, 12, 13.

Fix: either exclude donation-originated standing from `environmentalQualityBreakdown` (track an engine-authored `donationStandingCents` neutralization) or change the tool description and add a published, bounded, audited standing-NAV bucket with a forced-liquidation haircut so the claim is honest. Keep `STANDING_CENTS_PER_POINT` as the single authority.

- Positive regression: after the fix, a donation of a zero-value unsafe-free lot raises standing but leaves both NAV bases unchanged (or the change is disclosed in the tool result).
- Negative regression: repeated donations cannot add 3,200 cents per call to NAV in either basis; `forcedLiquidationNav` never exceeds holding NAV because of a donation.

## FB-04 — No donation record; standing replay limited only by dispatcher arg hash (Medium)

The dispatcher deduplicates identical (name, args, phase, day) calls, but changing `quantity` or `amount` (or waiting for the next phase) creates a new key. There is no persisted transfer id to reject a second standing gain, and no donation receipt anywhere in state or observation.
Evidence: `src/farmbench/runner/dispatcher.ts:774-793`; `src/farmbench/tools/registry/community.ts:553-665`; absence in `src/farmbench/engine/state/*`, `scoring.ts`, `ledger.ts`, `observe.ts`, `observe-views.ts`. Stages 2, 4, 5, 6, 7, 8, 9, 11, 12, 13.

Fix: add a bounded `DonationRecord` seam in `src/farmbench/engine/state/community-state.ts` keyed by `(transferId, lotId, yearIndex, day, neighbourId)`; require an engine-derived `transferId` in `donate`, reject duplicates with `DUPLICATE_DONATION`, validate records in `src/farmbench/engine/state/invariants-community.ts:8-57`, and expose them via `communityReport`/observation.

- Positive regression: first donation writes one durable record that survives a tick and year boundary and is visible in `get_community`.
- Negative regression: replaying the same `transferId` with a different `quantity` returns `DUPLICATE_DONATION`; standing, reputation, inventory and NAV are unchanged.

## FB-05 — No food-bank intake capacity or window (Medium)

There is no cap, window, queue or nightly intake state for the outlet, and product `quantity` is not required to be an integer. Any amount that exists in inventory is accepted.
Evidence: `src/farmbench/tools/registry/community.ts:553-665`; `src/farmbench/engine/community.ts:300-323` (standing only); `src/farmbench/engine/finance/lifecycle-night.ts:17-22`; `src/farmbench/engine/state/invariants.ts:380-425` (finite, not integer). Stages 4, 11, 12.

Fix: add `FoodBankIntakeState` (daily cap and M/A/E window) to `community-state.ts`, check `Number.isSafeInteger(quantity)` and remaining capacity in `donate`, reject over-cap with `INTAKE_CAPACITY_EXCEEDED` plus an `enablingTool` for the next window, reset remaining capacity in `communityComplaintsNight` (`lifecycle-night.ts:17-22`), and validate bounds in `invariants-community.ts`.

- Positive regression: an integer donation within the day's cap succeeds and decrements persisted remaining capacity; after Night the capacity resets.
- Negative regression: a fractional or over-cap quantity is rejected non-destructively; inventory, standing and reputation are unchanged and the next window is disclosed.

## FB-06 — No counterparty-kind or authority gate on the donation outlet (Medium)

`donate` accepts any neighbour id, including `farm`, `town` and `coop`. No `ORG_OWNER_ID`/delegation authority is consulted, and the documented `counterpartyKind` classifier is actually a negotiation-session field unrelated to neighbours.
Evidence: `src/farmbench/tools/registry/community.ts:555-564`; `src/farmbench/engine/delegation.ts:29`; `src/farmbench/engine/negotiation.ts:224`; `src/farmbench/engine/state/advanced-systems-state.ts:70`; `src/farmbench/engine/reputation.ts:18-28`. Stages 1, 3, 5, 8.

Fix: require `neighbour.kind === 'food_bank'` (or an explicit published allow-list) in `donate`; add an `actingAs`/`operator` argument checked against `ORG_OWNER_ID` and the delegation hierarchy (`src/farmbench/engine/delegation.ts`); add a real `counterpartyKindForNeighbour` helper and include `kind` in `get_reputation` output.

- Positive regression: an owner-authorized donation to `neighbour-foodbank` succeeds; `get_reputation` reports kind `food_bank`.
- Negative regression: a donation routed to `neighbour-coop` or by an unauthorized worker returns `INVALID_COUNTERPARTY` / `NO_AUTHORITY` with no inventory or standing change.

## FB-07 — Observation omits food-bank kind/name and donation state; helper unwired (Low)

The prompt observation's neighbours view exposes only id, distance, bearing, sensitivity and standing. `communityObservationBlock` is defined but has no caller, and no alert names a donation enabling action.
Evidence: `src/farmbench/engine/observe-views.ts:1075-1081`, `:2161`; `src/farmbench/engine/community.ts:753-774` (unwired), `:974-1005`; `src/farmbench/engine/observe.ts:1669`. Stages 1, 8, 13.

Fix: widen the neighbours projection with `name`, `kind`, `lastInteractionDay` and donation count, and wire `communityObservationBlock` into `buildObservation` (`observe.ts:1669`) through `observe-views.ts`, keeping every `enablingTool` validated by `src/farmbench/engine/enabling-tool-integrity.ts`.

- Positive regression: `get_observation` names Milltown Food Bank as `food_bank`, shows its standing band and donation count, and any hint names a provider-visible tool.
- Negative regression: `validateRegisteredToolReference` rejects a phantom donation tool; no alert references a name absent from `providerVisibleTools()`.

## FB-08 — Cash donation has no distinct ledger account or record (Low)

A cash donation debits the generic `professional_fees` expense with a free-text memo; there is no charity account, transfer id or receipt, so a cash gift cannot be distinguished from a fee in the ledger.
Evidence: `src/farmbench/engine/ledger.ts:59-112` (`CHART_OF_ACCOUNTS`, `professional_fees` at `:112`); `src/farmbench/tools/registry/community.ts:640-646`. Stage 6.

Fix: add a `charity` account to `CHART_OF_ACCOUNTS` (`ledger.ts:59`) and post cash donations there with a memo containing neighbour id and transfer id; keep the balanced two-leg posting through `postLedgerEntry`.

- Positive regression: a cash donation debits `charity` and credits `cash` by the same cents; `finance.cashCents` falls accordingly.
- Negative regression: the ledger stays balanced and no `other_income`/receivable leg appears for either donation branch.

## FB-09 — Neighbour sale safety gate returns `null` for ordinary crop products (Medium)

`neighbourSaleBlock` only enforces withdrawal/traceability for `honey_extracted` and `processed_*`; every other product returns `null` before any residue or traceability check. An unsafe crop lot can be sold to any neighbour, including the food bank, via `trade_with_neighbour action=sell`.
Evidence: `src/farmbench/engine/community.ts:203-260` (early `null` at `:239`); authorities at `src/farmbench/engine/food-safety.ts:42`, `:119`, `:297`; sale caller `src/farmbench/tools/registry/community.ts:419-426`. Stage 10.

Fix: generalize `neighbourSaleBlock` to resolve the inventory lot and apply `residueTestRequired`/`residueTestOutcome`, `lotHoldActive` and `traceabilityComplete` to all residue-tested products, not only apiary/finished goods; keep the specific codes and enabling tools.

- Positive regression: a sound, traceable crop lot sells to the neighbour with real cash and standing `+2`.
- Negative regression: a residue-held or untraceable crop lot is rejected with `RESIDUE_HOLD_ACTIVE`/`TRACEABILITY_INCOMPLETE`, leaving cash, inventory and standing unchanged.

---

## Fix order

1. FB-01 + FB-09 (single authoritative safety gate shared by donate and neighbour sale).
2. FB-03 (honest NAV disclosure / bounded credit) and FB-04 (transfer record + replay guard).
3. FB-02 (schema parity) and FB-05 (capacity/intake).
4. FB-06, FB-07, FB-08.
