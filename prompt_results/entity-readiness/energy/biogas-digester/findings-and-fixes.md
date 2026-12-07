# Biogas digester — findings and fixes

Source-verified unless noted. No runtime confirmation.

---

## BG-01

**Title:** `digesterNavDeltaCents` is published as a NAV delta but never reaches NAV and has the wrong sign/magnitude.

**Severity:** Medium.

**Exact location:** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (927-933); consumers at 981 (`SCALE_NOT_MET` data), 1080 (`build_digester` data) and `src/farmbench/engine/observe-views.ts`:1268 (gate).

**What the prompt/code claims:** The prompt asks that `digesterNavDeltaCents` reach `computeNav`/`computeDetailedNav` once. The helper's name and its use in `data.navDeltaCents` present it as a NAV effect.

**What current source actually does:** It returns `DIGESTER_ANNUAL_REVENUE_CENTS + round(DIGESTER_CAPITAL_CENTS × DIVERSIFIED_RESALE_SHARE) − DIGESTER_CAPITAL_CENTS = 1,000,000 + 1,200,000 − 2,000,000 = 200,000`. `computeNav` never calls it; it prices the digester structure at 1,200,000 and subtracts the 200,000 payable. The actual NAV change at build is `−2,000,000 + 1,200,000 − 200,000 = −1,000,000¢`.

**Why it matters:** The agent is told building the digester raises NAV by 200,000¢ when it lowers it by 1,000,000¢. One year of revenue is counted as an asset and the decommission liability is omitted.

**Exact fix:** Replace the body with the NAV-consistent basis: `round(DIGESTER_CAPITAL_CENTS × DIVERSIFIED_RESALE_SHARE) − DIGESTER_CAPITAL_CENTS − round(DIGESTER_CAPITAL_CENTS × DIVERSIFIED_DECOMMISSION_SHARE)` (renamed e.g. `digesterOpeningNavDeltaCents`), or remove `navDeltaCents` from tool data and gate observations on real state. If a prospective-return figure is wanted, label it `annualNetCents` and keep it separate from NAV.

**Positive regression scenario:** `navDeltaCents` equals `computeNav(after) − computeNav(before)` for a build at full condition (−1,000,000¢).

**Negative regression scenario:** After a year of structure wear the helper and `computeNav` move by the same additional write-down.

---

## BG-02

**Title:** Biogas settlement is manual-only with no deadline alert.

**Severity:** Medium.

**Exact location:** `#settleBiogasRevenue`; single caller `src/farmbench/tools/registry/diversification.ts`:358; no related alert in `src/farmbench/engine/observe-alerts.ts`.

**What the prompt/code claims:** A complete 365-day operational loop; the prompt exists to surface a standing energy claim that never settles.

**What current source actually does:** No Night or scheduler system calls `settleBiogasRevenue`, and no alert or named deadline prompts the agent when a digester is unsettled for the year.

**Why it matters:** An installed digester can sit unpaid for a season with no signal.

**Exact fix:** Add a year-end Night settlement or a named deadline alert with `enablingTool: settle_biogas_revenue` when `digester.lastSettledYearIndex !== clock.yearIndex`.

**Positive regression scenario:** An unsettled digester raises an alert naming `settle_biogas_revenue`.

**Negative regression scenario:** A settled digester raises none.

---

## BG-03

**Title:** Settlement readout overstates cash received.

**Severity:** Low.

**Exact location:** `src/farmbench/tools/registry/diversification.ts` (lines 362-378).

**What the prompt/code claims:** The tool publishes flat cash and coproduct value separately instead of netting them (design doc `enterprise-economics.md`).

**What current source actually does:** `flatCashCents` and `revenueCents` are both set to `DIGESTER_ANNUAL_REVENUE_CENTS`, but the settlement's cash delta is `1,000,000 − digestateValue − handlingCost` (the digestate value is paid out in cash in the cost-basis post). At 100 head the difference is 3,000¢; it grows with herd size.

**Why it matters:** An agent reconciling cash against the report finds a mismatch.

**Exact fix:** Report `flatCashCents: DIGESTER_ANNUAL_REVENUE_CENTS − digestateCostCents` (handling only) and expose `digestateProductionCostCents` (already present), or rename the field `grossContractCents`.

**Positive regression scenario:** `flatCashCents` equals the ledger cash delta of the settle call.

**Negative regression scenario:** `digestateCoproductCents` still equals the increase in digestate inventory value.

---

## BG-04

**Title:** `energyExport` observation slice is gated on a constant.

**Severity:** Low.

**Exact location:** `src/farmbench/engine/observe-views.ts` (line 1268).

**What the prompt/code claims:** Observations disclose state that exists.

**What current source actually does:** `digesterNavDeltaCents() > 0` is always true (200,000), so the slice is emitted even with no digester and no export meter, pointing at `settle_power_export`.

**Why it matters:** Agent friction; the advertised tool rejects with `NO_POWER_EXPORT`.

**Exact fix:** Gate on `exportQuote.exportableKwh > 0 || (state.extendedSystems?.diversified?.digesters.length ?? 0) > 0`.

**Positive regression scenario:** An empty farm emits no `energyExport` slice.

**Negative regression scenario:** A farm with a digester emits the slice with its annual revenue.

---

## BG-05

**Title:** Head gate is species-blind and is not re-checked at settlement.

**Severity:** Low.

**Exact location:** `#buildDigester` (line 973); `#settleBiogasRevenue` (line 1110).

**What the prompt/code claims:** A 100-head minimum for a manure-to-energy facility.

**What current source actually does:** It sums `herd.head` across every species, so 100 poultry satisfy it; after building, settlement pays the flat amount even if the herd is later sold down.

**Why it matters:** The gate does not represent manure feedstock, and the flat payment can outlive its feedstock.

**Exact fix:** Count manure-producing species (or animal units) in the gate, and either record a settlement feedstock check or document the flat contract as intentionally herd-independent.

**Positive regression scenario:** 100 poultry → `SCALE_NOT_MET`; 100 cattle → allowed.

**Negative regression scenario:** A qualifying herd still builds and settles once per year.

---

## BG-06

**Title:** Duplicate-build rejection can be masked by the power precondition.

**Severity:** Low.

**Exact location:** `#buildDigester` (lines 986-1000).

**What the prompt/code claims:** A second build is rejected with a specific code.

**What current source actually does:** The power check runs before the already-built check, so with an outage and no usable backup a second build returns `PRECONDITION_FAILED` (`power_unavailable`) instead of `ALREADY_BUILT`.

**Why it matters:** The agent gets a misleading reason and may try to restore power to "enable" a build that is already complete.

**Exact fix:** Move the `current.digesters.length > 0` check ahead of the power check.

**Positive regression scenario:** During an outage, a second build returns `ALREADY_BUILT`.

**Negative regression scenario:** A first build during an outage still returns `PRECONDITION_FAILED` with recovery tools.
