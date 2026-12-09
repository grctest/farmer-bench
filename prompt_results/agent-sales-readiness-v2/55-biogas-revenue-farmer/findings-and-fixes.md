# Findings and fixes - 55 biogas-revenue farmer

Ranked Critical / High / Medium / Low. No Critical findings.

Enhancement pass (source re-verification only, no runtime probe): every finding below was re-derived from current source. Dispositions are listed in the summary at the end.

Fix assessment: F55-1 is valid with `netCashCents` added; F55-2's fix is valid only as documentation while the flat contract is the published decision; F55-3 to F55-6 are valid as written; NEW-01 must be fixed once in the shared structure-occupancy gate (collides with report 53, NEW-01).

## High

No High findings remain after re-grading F55-1 (High -> Medium); see the Medium section.

## Medium

### F55-1 (High -> Medium) - Settle tool reports gross flat revenue while net cash is lower

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** the engine posts 1,000,000 cents of biogas cash but also debits cash for digestate production value and handling (`engine/diversified-enterprises.ts:1114-1176`); the tool returns `revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS` and `flatCashCents` unchanged (`tools/registry/diversification.ts:362-378`).
- **Why it matters:** the agent's feedback loop overstates the cash it earned, and a larger herd silently lowers net cash while the report stays flat.
- **Exact fix:** return `netCashCents` (annual - digestate value - handling) alongside the gross, or stop booking digestate at a cash cost and treat it as an inventory conversion.
- **Positive regression:** with 200 head, assert reported net equals actual cash delta.
- **Negative regression:** with 100 head, gross and net are both disclosed once, and a second call returns `ALREADY_SETTLED`.
- Re-grade rationale: the cash delta is `1,000,000 - 3H` cents (H = herd head), i.e. -0.3% at 100 head and -0.6% at 200 head; the engine data already carries `digestateCostCents` and `digestateProductionCostCents` through the tool's `...result.data` spread (`tools/registry/diversification.ts:371-377`), and `lat.md/enterprise-economics.md:69` documents publishing flat cash and coproduct value separately. That is a reporting/friction issue, not a High economically-exploitable or dead-capability one. The fix is valid; adding `netCashCents` is the missing piece.

### F55-3 - No Night/due-day biogas settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** the only caller of `settleBiogasRevenue` is `tools/registry/diversification.ts:358`; `lastSettledYearIndex` advances only on a successful call (`engine/diversified-enterprises.ts:1107-1109, 1207-1213`).
- **Why it matters:** missing the call in a year loses the flat payment with no deadline alert.
- **Exact fix:** add a due-day settlement sweep or a profit-opportunity entry with a deadline and enabling tool.
- **Positive regression:** passing the due day emits a notice naming `settle_biogas_revenue`.
- **Negative regression:** explicit settlement still pays once.
- Re-verified: no `settle_biogas_revenue` entry exists in `src/farmbench/engine/profit-opportunities.ts` (only `build_digester` is advertised for the digester), unlike energy which has one. Fix is valid as written.

## Low

### F55-2 (Medium -> Low) - Biogas revenue is independent of herd/feedstock

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `BIOGAS_REVENUE_IS_FLAT = true` (`engine/diversified-enterprises.ts:301`); cash posts `annualRevenueCents` regardless of head (`:1114-1130`); head only scales digestate (`:1110-1111`).
- **Why it matters:** the prompt's premise that herd size changes output is only true for the coproduct; the revenue mechanic is a fixed annuity. This is declared, but it is a partial mechanic for an agent expecting feedstock-driven output.
- **Exact fix:** either tie revenue to feedstock head with a published tariff, or make the flat contract explicit in `get_enterprise_status` and docs (it partly is).
- **Positive regression:** two farms with different herd sizes get different biogas revenue if the tariff is introduced.
- **Negative regression:** if kept flat, both farms get identical revenue and the status says so.
- Re-grade rationale: the flat leg is a published product decision (`BIOGAS_REVENUE_IS_FLAT`, surfaced as `flatRevenue` in `get_enterprise_status` at `tools/registry/diversification.ts:526`) and is documented in `lat.md/enterprise-economics.md:63`. It is not hidden state; the only residual friction is that the prompt premise assumes herd-scaled output. Low.

### F55-4 - Power gate is vacuous without a power seam

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `powerAvailable` returns true when `extendedSystems.power` is absent (`engine/power-system.ts:216-218`), and `buildDigester` gates on it (`engine/diversified-enterprises.ts:986-996`).
- **Why it matters:** in the default farm the advertised power gate never blocks.
- **Exact fix:** document the vacuous default or require installed power capacity for the digester.
- **Positive regression:** with a live outage and no generator, build is refused.
- **Negative regression:** with grid up, build proceeds.
- Re-verified: `src/farmbench/engine/power-system.ts:215-224` and `src/farmbench/engine/diversified-enterprises.ts:986-996` are unchanged.

### F55-5 - Decommission liability only settles on disposal

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** liability is booked at build (`engine/diversified-enterprises.ts:1013-1041`); cash payment is only in `retire_enterprise` (`tools/registry/diversification.ts:820-839`).
- **Why it matters:** same end-of-life gap as the energy sites; the liability can persist indefinitely.
- **Exact fix:** add an end-of-life settlement or document the perpetual obligation.
- **Positive regression:** aging/retirement posts the payable once.
- **Negative regression:** no double debit.
- Re-verified: no end-of-life caller exists (`decommission` grep finds only the booking, the two disposal branches and invariant checks). Cross-report: same root cause as report 53 F53-1; one lifecycle owner should discharge both.

### F55-6 - Digestate application is not gated on a standing crop

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `applyDigestate` checks digester, field and energy use but not `cropStand` (`engine/diversified-enterprises.ts:1219-1251`), then applies nutrients.
- **Why it matters:** nutrients can be applied to a bare field, which may be physically fine but bypasses the agronomic target check.
- **Exact fix:** add an advisory or gate for a standing crop, or document that bare-field application is intentional.
- **Positive regression:** bare field returns an advisory/gate.
- **Negative regression:** cropped field applies normally.
- Re-verified: `src/farmbench/engine/diversified-enterprises.ts:1219-1262` (no `cropStand` check).

## New findings (enhancement pass)

### NEW-01 (High) - `sell_structure` can sell the digester structure while the digester keeps paying revenue

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-115`) checks inventory storage, a diesel delivery, herd housing, machine lay-up and active work orders, but not `extendedSystems.diversified.digesters`. `sell_structure` (`:133-260`) then removes the structure and posts the resale proceeds, while `settleBiogasRevenue` only reads the `digesters[0]` record (`src/farmbench/engine/diversified-enterprises.ts:1094-1216`) and keeps paying the flat annual revenue plus digestate; the booked decommission liability also stays on the digester record.
- **Why it matters:** the digester's 60%-of-capital structure NAV can be cashed without retiring the revenue stream or the liability, which is an economic mint relative to the intended `retire_enterprise` disposal path (which pays proceeds and discharges the payable together, `tools/registry/diversification.ts:773-865`).
- **Exact fix:** include digester (and energy-site) ids in the structure occupancy gate so `sell_structure` returns `PRECONDITION_FAILED` with `enablingTool: retire_enterprise`; keep `retire_enterprise` as the single disposal owner.
- **Positive regression:** `sell_structure` on `DIGESTER-*` is refused and names `retire_enterprise`; `retire_enterprise` target `digester` still pays proceeds and decommission once.
- **Negative regression:** a non-enterprise structure still sells; the digester revenue stops after retirement and no payable is double-debited.
- Cross-report: the same occupancy gap affects energy installation structures (report 53, NEW-01). Fix once in the shared gate.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F55-1 | Corrected | High -> Medium; gross headline, but cost fields are disclosed and the delta is 30 cents/head |
| F55-2 | Corrected | Medium -> Low; flat revenue is a published product decision and surfaced in status |
| F55-3 | Confirmed | Medium; no Night sweep and no biogas profit-opportunity entry |
| F55-4 | Confirmed | Low; vacuous power gate in the default farm |
| F55-5 | Confirmed | Low; disposal-only decommission, same root as 53 F53-1 |
| F55-6 | Confirmed | Low; no standing-crop check |
| NEW-01 | New | High; digester structure can be sold while revenue and liability remain |

Counts: confirmed 4 / corrected 2 / invalidated 0 / new 1. No finding was invalidated; none was runtime-probed (runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ENERGY-STRUCT` - Energy/digester structures cannot be sold from a live site; retire pays resale once. Source: `tools/registry/structures.ts; tools/registry/diversification.ts`. Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
