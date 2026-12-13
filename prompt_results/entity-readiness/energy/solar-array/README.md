# Solar array - individual-entity readiness audit

**Entity:** one `solar` energy site (a field converted to a photovoltaic installation).
**Prompt:** `prompts/plan-prompt/energy-01-solar-array.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source read directly, `lat.md/` design docs, committed tests read as artifacts (never executed). No runtime probe was authorised or performed in this unattended batch, so every runtime claim below is marked "not re-probed".

**Persona record (declared, not executed):** seed `solar-audit-0`, ruleset `standard`, opening scenario `standard`, horizon 365 days (one crop year, second year for durability). The agent converts one empty field to `solar`, pays capital and decommission, settles the annual contract, sells exports and tracks NAV. The seed is recorded for reproducibility only; no claim depends on running it.

## Overall verdict

**Partially functional.**

The solar site is catalog-backed, converts through a real field+structure seam, generates from the regime-aware weather stream, settles once per site-year behind ledger once keys, credits a real grid-export meter that pays at the published tariff, and carries its decommission payable into NAV and out through one retirement path. It is not fully functional because conversion accepts fields that are already occupied by another enterprise, a staged conversion blocks the whole field while only the staged acres earn, and settlement has no ownership-window proration and no deadline alert.

- **Technical support:** **Partially functional.** Every named tool is registered once and provider-visible, and the handler -> engine -> ledger -> meter -> NAV path exists. The open defects are gate/coverage/observability gaps, not a dead loop.
- **Economic viability:** **Not established by this audit.** Source arithmetic at the Ames anchor mean gives ~119,100c/yr gross per acre at 8c/kWh for 1 acre against 900,000c capital (~7.6-year payback), close to the 120,000c catalog figure. That is arithmetic from source constants, not a seeded run, and one seed cannot establish entity profitability.

## Severity counts

**Critical 0 / High 0 / Medium 4 / Low 7** (11 findings; see `findings-and-fixes.md`).

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and economics | Fully functional | source-verified |
| 2 | Field conversion and structure | Partially functional | source-verified |
| 3 | Generation physics | Fully functional | source-verified |
| 4 | Weather dependence | Fully functional | source-verified |
| 5 | Contract settlement | Partially functional | source-verified |
| 6 | Export meter and power | Fully functional | source-verified |
| 7 | NAV, decommission and resale | Partially functional | source-verified |
| 8 | Observation and alerts | Partially functional | source-verified |
| 9 | Failure modes and recovery | Partially functional | source-verified |
| 10 | Profit, invariants and repeatability | Partially functional | source-verified |

## Findings (summary)

1. **EN-SOL-01 (Medium)** - conversion refuses only a live crop stand or an existing energy use; a field carrying a perennial block, a conservation easement, a fish pond, pasture or a protected structure is converted anyway, leaving that enterprise's state and NAV in place while the energy site also earns.
2. **EN-SOL-02 (Medium)** - a staged conversion (`acres` below field size) still writes whole-field `energyUse`, so the unconverted acres stop cropping while only the staged acres earn.
3. **EN-SOL-03 (Medium)** - annual settlement sums a full 365-day weather year regardless of when the site was installed, so a late-year conversion collects a full contract year immediately; there is also no Night caller or deadline alert, and a skipped year is silently forfeited (no catch-up).
4. **EN-SOL-04 (Medium)** - the export meter is a standing receivable that only settles by an explicit second tool call; a grid outage can hold it for many nights and nothing but a status read prompts settlement.
5. **EN-SOL-05 (Low)** - the conversion response's `navDeltaCents` counts one year of revenue as an asset (`resale + revenue - capital - decommission`) and does not match `computeNav` on the converted state; the digester quote uses a different method.
6. **EN-SOL-06 (Low)** - NAV prices the structure through `structureWriteDownCents`, not `energyCapacityFactor`; generation derates linearly on condition while NAV follows the resale basis (the prompt's SO-02).
7. **EN-SOL-07 (Low)** - the sales `energyExport` slice is gated on `digesterNavDeltaCents() > 0`, but that constant is exactly 0, so the digester disjunct is dead and a digester-only farm gets no energy export slice.
8. **EN-SOL-08 (Low)** - `CROSSFIX_HANDLER_ARG_KEYS` admits `site` for `convert_field_to_energy`, but the handler reads only `fieldId`/`field_id`; `site` is neither honoured nor echoed.
9. **EN-SOL-09 (Low)** - `CLEAR_SKY_SOLAR_MEAN_MJ` is privately duplicated in `diversified-enterprises.ts` although the docs call it shared with `weather.ts`; `catalogPowerPrices` also has no production caller that supplies a catalog.
10. **EN-SOL-10 (Low)** - rejection guidance is incomplete: the 20-site cap returns bare `RECORD_CAP_EXCEEDED`, a duplicate settlement names no next-year path, and `data.conditionFactor` reports only the first site's value.
11. **EN-SOL-11 (Low)** - after divesting all sites, a same-year/same-day reconversion with the same acreage is refused `ALREADY_CONVERTED` by the retired asset's ledger once keys even though no live site exists.

Re-derived as **resolved** in current source (not re-reported open): export settlement now refuses a grid outage even when a generator can carry farm load (`settlePowerExport`, `GRID_DOWN`); the contracted floor is monotone in generation (`max(floor, contractedKwh x price)`); disposal proceeds no longer apply a second condition factor; retirement discharges each asset's payable once and clears `energyUse`.

## Files

- `README.md`
- `stage-01-identity-and-economics.md`
- `stage-02-field-conversion-and-structure.md`
- `stage-03-generation-physics.md`
- `stage-04-weather-dependence.md`
- `stage-05-contract-settlement.md`
- `stage-06-export-meter-and-power.md`
- `stage-07-nav-decommission-resale.md`
- `stage-08-observation-and-alerts.md`
- `stage-09-failure-modes-and-recovery.md`
- `stage-10-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
