# Stage 8 - Settlement evidence over a season

Question: does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence used

Operator constraint: no full-year run was executed for this audit. The 365-day
claim rests on the committed reference artifact
`docs/reference/scripted-year-baseline.json`, plus this audit's opening-state
dispatcher probes for the reserve-failure/relist branch that the artifact does
not exercise.

### Committed artifact, seed 1 - `machinery_resale_auction`

```json
{
  "scenario": "machinery_resale_auction",
  "seed": "1",
  "core": true,
  "outcome": "completed",
  "finalHash": "c79ac95781531ccf05716ee1ceca0c02fce723df91c49e591bb7b1201589a88a",
  "openingNavCents": 35110638,
  "terminalNavCents": 34203807,
  "profitCents": -906831,
  "ledgerBalanced": true,
  "targetAccount": "cash",
  "targetValueFlowCents": 891352,
  "toolCodes": [
    { "tool": "list_machine_auction", "code": "OK" },
    { "tool": "settle_machine_auction", "code": "OK" }
  ]
}
```

The `891,352c` cash flow is exactly this audit's probed net proceeds for the
opening utility tractor, so the artifact and the live dispatcher path agree.

### Committed artifact, seed 3 - persona lens 49

```json
{
  "lens": "49-machinery-auction-farmer",
  "seed": "3",
  "metric": "nav",
  "deltaCents": 349952,
  "pass": true,
  "carefulHash": "23e25ae8b74373eea2fcfb9a36b6ea02f6ecfaa6bac8f5d7e5675c38482ef556",
  "controlHash": "5b0e8ee8e05840bf8ab2860d4825f98ff95777a416771c39170c86adf965d512"
}
```

The careful (auction-lens) arm ends `349,952c` of NAV above the control arm on
the fixed lens seed, with both terminal hashes recorded. The lens seed is 3, not
1, because `lat.md/scoring.md#NAV and counterfactual evidence` documents the
committed lens artifact on seed 3 (`LENS_COUNTERFACTUAL_SEEDS` tries 2/3/1 and
the fallback is 3).

## Reading the evidence

- **Cash: real.** `targetAccount: "cash"`, `targetValueFlowCents: 891,352`,
  `ledgerBalanced: true`, and the same figure reproduced live. The auction is
  not notice-only or advisory.
- **NAV: real but inconsistent.** The machinery bucket is
  `sum(machine.resaleValueCents)` (`scoring.ts#computeDetailedNav`); removing a
  machine removes its mark and the cash arrives. On the probed tractor the sale
  moves NAV `+553,852c` versus holding (`891,352 - 337,500`), which is why the
  lens counterfactual can pass while the surrounding year still loses money
  (`-906,831c`). The audit is about the auction flow, not broad profitability.
- **Receivables: not used.** Machinery auctions settle cash; no receivable is
  minted.
- **Buyer standing: untouched by design.** `lat.md/machinery-labor.md` states
  equipment-dealer paths are standing-neutral and `reputation.ts#COUNTERPARTY`
  has no dealer key. Nothing moves on the auction path.
- **Reserve failure + relist over a season: not covered by the committed
  artifact.** Its scripted steps are only `list_machine_auction` then
  `settle_machine_auction` with no reserve. This audit's seed-1 probe covers the
  failure (`-7,500c`), relist (`0c`) and second failure (`0c`) at the opening
  state, but not the compounding season effect.

## What works

- The value flow is observable and real on a full-year seed-1 scenario and on
  the seed-3 lens.
- One deterministic hammer drives both the mark and the settlement.

## What is missing

- Season evidence for the reserve-failure/relist path, and for a multi-listing
  season that could exhaust the 32-record array (F49-03).
- Season evidence for the valuation premium: the lens proves a relative NAV
  gain, but not whether that gain is auction premium versus real marketing value
  (F49-02).

## Verdict

**Works for cash settlement; incomplete as evidence for the full auction loop.**
The only thing that is cosmetic is the absence of a sale notice and the hidden
post-failure listing state, not the money.
