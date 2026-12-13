# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash.** A direct `sell_spot` posts sale proceeds (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:750-779`); an enforced haul posts freight (`logistics.ts:1238-1254`) and handling (`src/farmbench/engine/crop-haul.ts:563-572`), then settlement posts the ticket cash (`logistics.ts:1904-2007`); a missed window posts 8 c/bu (`src/farmbench/engine/market-system.ts:1079-1085`).
- **NAV.** Cash and inventory feed `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`), so these cash movements are real NAV movements, not labels.
- **Standing.** Sale reputation and delivery standing are persisted and priced (`market-system.ts:1125-1132`; `logistics.ts:1945`; `src/farmbench/engine/buyer-standing.ts:104-155`).
- **Receivables.** None on the spot/elevator path (cash settlement); deferred-payment receivables belong to contract paths outside this lens.

## What is broken or missing for an agent

- **The default run does not exercise the delivery mechanic at all (H32-01).** The opening standard run settles direct because `sell_spot` uses `hasDeliveryInfrastructure`, not `deliveryEnforcementEnabled` ([stage-02-flag-source.md](stage-02-flag-source.md)).
- **The enforced path is not the only settlement path (M32-01)** and its `scheduleHaul` route is freight-free (M32-02) ([stage-04-booking-dependency.md](stage-04-booking-dependency.md), [stage-05-settlement-path.md](stage-05-settlement-path.md)).
- **The standing effects are keyed inconsistently (M32-05)** ([stage-07-evidence.md](stage-07-evidence.md)).
- **No full-season evidence (L32-08).** The checked-in 365-day baseline (seed 1) does not compare enforced versus direct, and this batch forbids running one. Runtime is **not re-probed**.

## What a fixed-seed probe would have to show (not run here)

1. Same seed, two sessions: default and `enforceDelivery: true`.
2. Default: `sell_spot` returns `OK` with cash; no `DELIVERY_REQUIRED`; no booking.
3. Enforced: `sell_spot` returns `DELIVERY_REQUIRED`; `schedule_delivery` + `haul_load` + `settle_elevator` return `OK`; freight and handling reduce cash; the ticket net equals the settlement cash delta.
4. One missed window: exactly one 8 c/bu cash penalty, one standing drop under a named key, and the notice.
5. The two runs' cash/NAV/standing deltas are recorded as the evidence that the seam changes outcomes.

## How to fix

- Unify the enforcement authority and echo ignored `scheduleHaul` (H32-01).
- Charge freight on every haul entry point (M32-02).
- Route or document the two delivered-lot settlement paths (M32-01).
- Unify the standing key (M32-05).
- Add the two-run reference scenario above.

## Evidence

- Source symbols: `sellSpotLot`, `settle_elevator`, `applyDeliveryWindowMisses`, `computeNav`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).
