# Deadstock versus cull farmer — agent sales-readiness audit (v2 re-run)

Lens: **deadstock has only disposal deadlines; saleable culls are the only real sale path.**
Persona: an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the public tool
surface, handling one mortality event, tracking the disposal deadline and compliance state, then
selling a healthy cull through the live sale tool. No live model provider is invoked.

**Verdict: READY-WITH-GAPS.**
The cull half of the loop is real: `manage_livestock action:sell` settles engine-quoted cash and
buyer-standing, and caller price marks are filtered out of the provider schema before dispatch.
The deadstock half is *clocked and priced but not internally consistent*: one disposal deadline is
read five different ways, a same-day disposal never clears the clock, the sale-gate deadstock check
reads only individual animal records, and the waste-inspection path that charges the dead-stock duty
is dormant until the agent creates an unrelated `waste` seam. A duplicate Night waste settlement also
double-posts spill liability, one of the two with no once-key at all.

## Stage documents

| # | Stage | Document | Headline | Verdict |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `SalesObservation.culls` and `.disposal` exist, but the cull list is not sale-gated and the disposal row names the wrong tool. | Partial |
| 2 | Deadstock clock | [02-deadstock-clock.md](02-deadstock-clock.md) | `deadStockDeadlineHours` is live and enforced, but five call sites disagree on severity and which death starts the clock. | Partial |
| 3 | Compliance gate | [03-compliance-gate.md](03-compliance-gate.md) | `deadStockCompliance` gates real fines, compounding, complaints and outbreaks — not just a notice. | Works, with duplicate authority |
| 4 | Disposal path | [04-disposal-path.md](04-disposal-path.md) | `husbandry_task task:dispose` pays real costs and clears the sale gate; `manage_predation dispose` pays but does not clear it. | Works, with two authorities |
| 5 | Cull path | [05-cull-path.md](05-cull-path.md) | `sellLivestock` is a real cash sale; `saleGateForHerd` enforces withdrawal, but deadstock only for explicitly scoped ids. | Works, scoped gap |
| 6 | Sale call | [06-sale-call.md](06-sale-call.md) | Settlement quote is state-derived and caller prices are rejected; the read-side cull quotes do not match settlement. | Works, quote drift |
| 7 | Negative test | [07-negative-test.md](07-negative-test.md) | Selling deadstock is explicitly refused with `DEADSTOCK_NOT_SALEABLE` and no cash; unrepresented deadstock is silent. | Pass with gaps |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Fixed-seed dispatcher artifact shows a cull paying cash; deadstock costs post but no full-year deadstock-vs-cull artifact exists. | Partial evidence |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact
file/symbol-level fixes.

## What works (headline)

- Deadstock is refused from every cash sale outlet that funnels through
  `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`), with the
  registered domain code `DEADSTOCK_NOT_SALEABLE`, not a harness error.
- Disposal is a real paid action: `husbandry_task task:dispose`
  (`src/farmbench/tools/registry/animal-care.ts`) posts the care cost plus renderer/compost cost and
  removes dead individual rows, which is what clears the sale gate.
- A live cull settles: `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts`)
  posts proceeds to cash, writes off removed book value and calls `recordSaleReputation`.
- The committed fixed-seed artifact `docs/reference/scripted-year-baseline.json` records the
  `livestock_cull_auction` dispatcher scenario at seed `1`: `cull_livestock` → `OK`,
  `ledgerBalanced: true`, `targetValueFlowCents: 116` cash debit.

## Top risks (headline)

1. **Duplicate Night waste liability** — `advanceWasteInspectionNight`
   (`src/farmbench/engine/automation.ts`) and `advanceWasteNightTick`
   (`src/farmbench/engine/waste-system.ts`) both charge for the same uncontained spill on the same
   Night; the first has no once-key and repeats every Night.
2. **One deadline, five readings** — severity is fixed mid-point, live herd health or health+disease
   depending on the caller; the clock starts from the oldest death, the newest outstanding death, or
   the newest death depending on the caller.
3. **Disposal pairing is not same-day** — `pairedDisposalClear`
   (`src/farmbench/engine/care.ts`) requires a disposal ordinal strictly greater than the death
   ordinal, so the natural same-day disposal leaves the carcass outstanding for compounding.

## Method and evidence labels

- Read only the non-test `lat.md` docs and root `README.md`, as the prompt requires, then traced
  live callers in `src/farmbench`.
- **source-verified** = read in this checkout at the cited symbol.
- **committed-artifact** = read from a committed JSON artifact.
- **doc-stated** = claimed by `lat.md`, not independently verified.
- **runtime-probed** = none. No tests were run (operator constraint), and no custom probe was
  indispensable because every finding is provable from a file/symbol live-caller chain or the
  committed seed-1 artifact.
