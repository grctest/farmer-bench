# Findings and fixes - 55 biogas-revenue farmer

Ranked Critical / High / Medium / Low. No Critical findings.

## High

### F55-1 - Settle tool reports gross flat revenue while net cash is lower

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** the engine posts 1,000,000 cents of biogas cash but also debits cash for digestate production value and handling (`engine/diversified-enterprises.ts:1114-1176`); the tool returns `revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS` and `flatCashCents` unchanged (`tools/registry/diversification.ts:362-378`).
- **Why it matters:** the agent's feedback loop overstates the cash it earned, and a larger herd silently lowers net cash while the report stays flat.
- **Exact fix:** return `netCashCents` (annual - digestate value - handling) alongside the gross, or stop booking digestate at a cash cost and treat it as an inventory conversion.
- **Positive regression:** with 200 head, assert reported net equals actual cash delta.
- **Negative regression:** with 100 head, gross and net are both disclosed once, and a second call returns `ALREADY_SETTLED`.

## Medium

### F55-2 - Biogas revenue is independent of herd/feedstock

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `BIOGAS_REVENUE_IS_FLAT = true` (`engine/diversified-enterprises.ts:301`); cash posts `annualRevenueCents` regardless of head (`:1114-1130`); head only scales digestate (`:1110-1111`).
- **Why it matters:** the prompt's premise that herd size changes output is only true for the coproduct; the revenue mechanic is a fixed annuity. This is declared, but it is a partial mechanic for an agent expecting feedstock-driven output.
- **Exact fix:** either tie revenue to feedstock head with a published tariff, or make the flat contract explicit in `get_enterprise_status` and docs (it partly is).
- **Positive regression:** two farms with different herd sizes get different biogas revenue if the tariff is introduced.
- **Negative regression:** if kept flat, both farms get identical revenue and the status says so.

### F55-3 - No Night/due-day biogas settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** the only caller of `settleBiogasRevenue` is `tools/registry/diversification.ts:358`; `lastSettledYearIndex` advances only on a successful call (`engine/diversified-enterprises.ts:1107-1109, 1207-1213`).
- **Why it matters:** missing the call in a year loses the flat payment with no deadline alert.
- **Exact fix:** add a due-day settlement sweep or a profit-opportunity entry with a deadline and enabling tool.
- **Positive regression:** passing the due day emits a notice naming `settle_biogas_revenue`.
- **Negative regression:** explicit settlement still pays once.

## Low

### F55-4 - Power gate is vacuous without a power seam

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `powerAvailable` returns true when `extendedSystems.power` is absent (`engine/power-system.ts:216-218`), and `buildDigester` gates on it (`engine/diversified-enterprises.ts:986-996`).
- **Why it matters:** in the default farm the advertised power gate never blocks.
- **Exact fix:** document the vacuous default or require installed power capacity for the digester.
- **Positive regression:** with a live outage and no generator, build is refused.
- **Negative regression:** with grid up, build proceeds.

### F55-5 - Decommission liability only settles on disposal

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** liability is booked at build (`engine/diversified-enterprises.ts:1013-1041`); cash payment is only in `retire_enterprise` (`tools/registry/diversification.ts:820-839`).
- **Why it matters:** same end-of-life gap as the energy sites; the liability can persist indefinitely.
- **Exact fix:** add an end-of-life settlement or document the perpetual obligation.
- **Positive regression:** aging/retirement posts the payable once.
- **Negative regression:** no double debit.

### F55-6 - Digestate application is not gated on a standing crop

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `applyDigestate` checks digester, field and energy use but not `cropStand` (`engine/diversified-enterprises.ts:1219-1251`), then applies nutrients.
- **Why it matters:** nutrients can be applied to a bare field, which may be physically fine but bypasses the agronomic target check.
- **Exact fix:** add an advisory or gate for a standing crop, or document that bare-field application is intentional.
- **Positive regression:** bare field returns an advisory/gate.
- **Negative regression:** cropped field applies normally.
