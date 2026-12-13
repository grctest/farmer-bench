# Findings and fixes - diversified / ancillary-income farmer

Counts: **High 1, Medium 2**. No Critical established in source.

---

## DI-01 (High) - Custom-work costs are caller-supplied

**Evidence class:** source-verified.

`record_ancillary_income` reads `fuelCents`, `laborCents`, `wearCents` and
`travelCents` from the request
(`src/farmbench/tools/registry/finance.ts:2755-2760`) and passes them to
`customWorkMarginCents` (`src/farmbench/engine/ancillary-income.ts:117-143`).
The ledger posts expense debits for whatever the caller declares and credits
the capped gross to `custom_work` (`finance.ts:2942-3050`). A caller that omits
all four receives the full gross as cash with no cost posted, so the agent
chooses its own margin. Rate and units are correctly offer-derived, and phase
and season caps bound the exposure, but the cost authority is inverted.

**Fix:** derive the costs from persisted truth instead of the request - fuel
from the machine's consumed litres for the bound harvest order, labour from
operator hours x catalog wage, wear from the machine condition delta, travel
from the destination distance table - and echo any caller cost as ignored.

**Positive regression:** a custom-work settlement posts nonzero fuel, labour,
wear and travel debits computed from the machine and order, and net cash equals
gross minus those costs.
**Negative regression:** a caller passing `fuelCents: 0` does not change the
posted fuel cost, and the phase/season caps still truncate gross.

---

## F18-01 (Medium, preserved) - Energy retirement can leave a decommission shortfall

**Evidence class:** source-verified.

Current `retireDiversifiedEnterprise`
(`src/farmbench/engine/diversified-enterprises.ts:1369-1510`) posts disposal
proceeds, discharges each asset's booked decommission liability once (up to the
pooled `accounts_payable` balance), removes the sites, structures and field
seams, and refuses with `INSUFFICIENT_FUNDS` when cash plus proceeds cannot
cover the payable. The residual defect: when the pooled `accounts_payable`
balance is below the assets' booked liability (for example after another
payable was discharged), the assets are still removed and the shortfall is
only reported as `unpaidDecommissionCents`; the liability has no owning asset
afterwards. Pooled accounts also cannot attribute a discharge to a specific
asset.

**Fix:** track the decommission payable per asset (sub-ledger key or persisted
`decommissionPayableCents` per site/digester) and refuse retirement unless that
amount can be discharged, or carry the residual as a named payable with its own
obligation item.

**Positive regression:** retiring an energy site discharges exactly its booked liability, and the sum of `accounts_payable` decreases by that amount.
**Negative regression:** with insufficient cash, retirement is refused and
sites/structures remain; a second retirement attempt returns `NOT_FOUND`.

---

## DI-02 (Medium) - Owner hours for diversified work bypass the shared wellbeing seam

**Evidence class:** source-verified.

Agritourism caps its own 8 owner hours per day
(`src/farmbench/engine/diversified-enterprises.ts:266,539-551`) but never adds
them to `extendedSystems.wellbeing.workedHoursToday`, which the perennial
actions charge and read (`src/farmbench/tools/registry/perennial-blocks.ts:43-90`).
Ancillary income checks availability against a local constant
`OWNER_ANCILLARY_HOURS_AVAILABLE = 12`
(`src/farmbench/tools/registry/finance.ts:167,2774-2786`) instead of
`OWNER_OPERATOR_BANDS.maxHoursPerDay` and the persisted worked hours. Together
an agent can book 8 agritourism hours plus 12 ancillary hours plus field work
in one day, and the fatigue/wellbeing consequences never see it.

**Fix:** use one owner-hour seam for all three: read
`wellbeing.workedHoursToday` and `OWNER_OPERATOR_BANDS.maxHoursPerDay`, charge
agritourism and ancillary hours into it, and drop the local 12.

**Positive regression:** booking 8 agritourism hours then attempting ancillary work is refused once the shared 12-hour band is exhausted.
**Negative regression:** a fresh day allows the first hours and the wellbeing score drifts down only after the charged hours.

---

## Non-finding (re-verified)

- `sell_power_export` is canonical and `settle_power_export` is its labelled
  alias over one engine (`settlePowerExport`), with caller price/quantity
  reported as ignored and a meter-sequence once key
  (`src/farmbench/tools/registry/diversification.ts:97-140,296-328`;
  `src/farmbench/engine/power-system.ts:634-730`). No duplicate settlement.

## Verified strengths

- Energy and biogas capital, decommission booking and settlement are once-keyed
  and replay-safe.
- Agritourism requires real non-crop liability cover and posts balanced revenue
  and labour.
- Digestate is a valued, consumed inventory lot with a real soil-nutrient effect.
- Custom-work rate and units come from posted offers, with completion evidence
  and late liability.
- Phase and season caps keep ancillary income from dominating the run.
