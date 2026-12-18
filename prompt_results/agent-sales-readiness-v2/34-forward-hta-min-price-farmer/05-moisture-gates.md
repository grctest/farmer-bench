# Stage 5 — Moisture gates

Question: does a moisture-failing delivery get rejected or repriced at the gate, and does the
resulting state survive the season?

## What the docs promise

- `lat.md/environmental-systems.md` (`Fail-closed gates and recovery`, line 83): "a contract-spec
  rejection above `maxMoisturePct` is excused from shortfall, but a severe elevator safety
  rejection still posts the buyback penalty and default."
- `lat.md/marketing-channels.md` (`Elevator and freight`): wet grain is dried/docked through the
  grain-handling profile.

## What the code does

`src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` lines 1204–1225:

- **Severe elevator moisture** (`moisturePct > elevator_severe_moisture_pct`): bare `continue` —
  no counter, no notice, no drying offer. The lot is silently skipped and becomes shortfall.
  Corn's severe gate is 22% (`catalog/data/grain-handling.json`), so ordinary wet harvest corn is
  affected.
- **Contract spec** (`moisturePct > contract.maxMoisturePct`): `moistureRejectedQuantity +=
  lot.quantity; continue`. These bushels are "excused" from shortfall at lines 1318–1326.
- **Below severe gate**: scale shrink and elevator drying fee are applied through
  `elevatorScaleShrink`/`elevatorDryingFeeCents` (lines 1226–1274), i.e. the grain is repriced,
  not rejected.

## What the probes show (seed 1)

1. **Contract-spec rejection produces an invariant-invalid contract.** Probe: 200-bu corn lot at
   20% moisture, forward with `maxMoisturePct: 15`. Settled contract: `delivered 0`, `shortfall 0`,
   `status settled`, `moistureRejected 200`. `assertStateInvariants` throws
   `forward contract FWD-0-1-0001 is invalid`. Cause: line 1328 overwrites `deliveredQuantity` with
   `contract.quantity - excusedQuantity`, while `src/farmbench/engine/state/invariants.ts#assertMarket`
   (lines 1838–1842) requires a settled contract to have `deliveredQuantity === quantity` and
   (lines 1846–1851) requires `delivered + shortfall === quantity` for every non-open status. The
   run cannot pass the next validated tick.
2. **A wet shortfall also produces an invalid contract.** Probe: 40-bu lot at 20% against a 100-bu
   forward with the grain-handling catalog. Settled: `delivered 37.3`, `gross 40`, `shrink 2.7`,
   `shortfall 60`, `status defaulted` → `assertStateInvariants` throws the same error. Cause:
   shortfall is computed from *gross* delivered (`remaining = quantity - gross`, line 1311/1322)
   while `deliveredQuantity` is the *paid* (post-shrink) amount, so
   `delivered + shortfall = quantity - shrink`.
3. **A wet full delivery passes** (`delivered 100`, `gross 107`, `shrink 7`, shortfall 0) because
   line 1328 resets delivered to the contract quantity.

## Why it matters for the persona

The persona explicitly delivers "conforming and moisture-failing grain". Either moisture branch
ends the season: the spec branch leaves a state the invariant hub rejects (the phase cannot be
committed), and the severe branch quietly charges the buyback with no message naming moisture or
`dry_batch`. `maxMoisturePct` is also absent from the provider schema (stage 2), so a native agent
cannot even set the spec it would later crash on.

## How to fix

- Treat excused bushels as neither delivered nor short: set
  `shortfallQuantity = remaining + excusedQuantity` (so `delivered + shortfall = quantity`), or keep
  `deliveredQuantity = quantity` and carry `excusedQuantity` as a separate receipt field.
- Compute shortfall from the same quantity basis as `deliveredQuantity` (paid bushels):
  `remaining = quantity - deliveredQuantity - excusedQuantity`.
- Make `assertMarket` reconcile shrink explicitly (`delivered + shortfall + shrink === quantity`) or
  store gross delivered as the promise-satisfying field.
- For the severe gate, count the rejected bushels and emit a bounded notice with
  `enablingTool: 'dry_batch'` (or `manage_storage`) instead of a silent skip.
- Advertise `maxMoisturePct` in the tool schema.
