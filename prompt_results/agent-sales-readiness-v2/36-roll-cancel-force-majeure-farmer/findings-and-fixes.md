# Findings and fixes - 36 roll cancel force majeure farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **1 High, 4 Medium, 2 Low, 0 Critical.**

---

## High

### R36-01 - Rolling a min-price contract overwrites its floor with spot

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** a `min_price` contract stores its clamped floor in `priceCentsPerUnit` at signing (`src/farmbench/engine/marketing-contracts.ts:565-591`) and settles at `max(priceCentsPerUnit, deliverySpot)` (`:1131-1132`). `roll_forward_contract` sets the new price to the current spot for every non-priced-HTA variant (`src/farmbench/tools/registry/advanced-systems.ts:1360-1362`) and writes it back (`:1426-1431`). Its `structuredPayoffCents` is computed from the old floor (`:1457-1464`).
- **Why it matters:** the agent pays the min-price premium for a floor (`marketing-contracts.ts:623-655`) and loses it by rolling - silently, while the result reports the old floor's payoff. A lower market after the roll means no floor protection.
- **Exact fix:** keep the floor in its own field (or skip re-pricing for `min_price` and `basis`, as priced HTA already skips), and compute the reported payoff from the stored contract.
- **Positive regression:** rolling a min-price contract with a falling market keeps `max(floor, spot)` at settlement and the reported payoff matches.
- **Negative regression:** the roll fee still posts exactly once.

---

## Medium

### R36-02 - The roll re-prices at spot, not at the delivery-day quote

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** the tool description says "at the engine delivery-day quote" (`advanced-systems.ts:1314-1315`), but the new price is `marketPrice(...)` (spot) (`:1334`, `:1360-1362`); no term-structure helper is used.
- **Why it matters:** rolling a plain forward forfeits its `FORWARD_PREMIUM_BPS` premium unless spot has risen; the "captured spread" is a spot reset, not a deferred-delivery quote.
- **Exact fix:** price the new delivery with `futuresQuoteCents` for the new delivery day (the helper already exists in `markets.ts`), or document the roll as a spot reset.
- **Positive regression:** the rolled price equals the delivery-day quote used elsewhere for the same crop/day.
- **Negative regression:** a priced HTA still keeps its lock.

### R36-03 - A roll can move delivery earlier

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** the tool validates only `deliveryDay` 1..365 (`advanced-systems.ts:1410-1421`); it accepts the current day or an earlier one although the description says "roll ... to a later delivery" (`:1315`).
- **Why it matters:** an agent can accelerate settlement (and the shortfall/default clock) while paying a roll fee.
- **Exact fix:** require the new absolute delivery day to be strictly after the stored one.
- **Positive regression:** an earlier day returns `VALIDATION_ERROR` with unchanged state.
- **Negative regression:** a later day still rolls.

### R36-04 - One force-majeure filing relieves the whole farm permanently

- **Evidence class:** source-verified (scan plus live-caller chain).
- **Evidence:** `fileForceMajeureRecord` is the only writer of `state.forceMajeure` (`marketing-contracts.ts:239-301`) and nothing clears or dates it (reference scan). The claim gate reads it with no contract, crop or field scope (`advanced-systems.ts:1853-1867`), so one filing satisfies `weatherRecord` for every future claim in the run.
- **Why it matters:** force majeure becomes a permanent farm-wide relief lever; each relieved contract only pays the cancellation fee at delivery.
- **Exact fix:** stamp and expire the filing by event window, and scope evidence to the contract's crop/fields.
- **Positive regression:** a claim outside the event window is denied.
- **Negative regression:** a claim with an active recorded event is still granted.

### R36-05 - The relief fee is deferred cash with no payable, and relief locks the contract

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `claim_force_majeure` posts nothing; the fee posts in `settleDueForwardContracts` when the relieved contract is due (`marketing-contracts.ts:1022-1081`). A relieved contract is no longer `open`, so roll/cancel refuse it (`advanced-systems.ts:1326-1332`, `:1672-1678`).
- **Why it matters:** if the run ends before the delivery day, the relief fee is never paid; meanwhile the agent cannot exit the contract. There is no payable to observe or settle.
- **Exact fix:** post the fee (or an explicit payable) at claim time and document the lock.
- **Positive regression:** the fee is visible in cash/payable immediately after a granted claim.
- **Negative regression:** a denied claim still posts nothing.

---

## Low

### R36-06 - HTA and basis lock fee bands are quoted but never charged

- **Evidence class:** source-verified (scan plus live-caller chain).
- **Evidence:** the menu publishes `hta_lock`/`basis_lock` (`marketing-contracts.ts:57-90`; observation `src/farmbench/engine/observe-views.ts:1330-1335`), but `priceHtaContract` (`marketing-contracts.ts:725-828`) and basis signing (`:592-599`) post nothing; the fee helpers have no posting caller.
- **Why it matters:** the quoted fee bands overstate the cost of those variants and no ledger records them.
- **Exact fix:** post the fees behind once keys or remove the rows.
- **Positive regression:** pricing an HTA posts exactly one lock fee (or the menu omits it).
- **Negative regression:** a second `price_hta` is still refused.

### R36-07 - No 365-day evidence

- **Evidence class:** source-verified (checked-in artifact plus test source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) has no roll/cancel/force-majeure scenario; unit tests cover the tools but were not run in this batch.
- **Why it matters:** the full-season claim is not regression-protected.
- **Exact fix:** add the probe in [stage-07-dispatcher-probe.md](stage-07-dispatcher-probe.md) to the reference year.
- **Positive regression:** the artifact records one roll, one cancel and one relief with their cash deltas.
- **Negative regression:** existing reference scenarios stay unchanged.
