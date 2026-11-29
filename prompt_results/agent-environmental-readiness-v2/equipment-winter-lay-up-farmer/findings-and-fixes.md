# Findings and fixes — equipment winter-lay-up farmer (re-run)

Severity order High → Medium → Low. All findings re-verified this pass. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## F-01 — High — Profit lens is a 1-day condition proxy that never lays up a machine

**[S]** `runner/lifecycle-drivers-environmental.ts#machineLens:460-471` backs id `equipment-winter-lay-up-farmer` at `:950-956` with `SOUND`/`WORN` patches and arms `['stored','exposed']`; there is no lay-up step. **[S]** `scenario-library.ts:795` defaults to one day for specs without `horizonDays`. **[C]** committed row (seed 3, `deltaCents: 349952`, identical to the cold-start and flood lenses) in `docs/reference/scripted-year-baseline.json`.

**Fix:** add a 365-day `winter_lay_up` driver that stores careful versus exposed fleets through the public tool, then compares condition, resale, the 8,500-cent cost and NAV.

## F-02 — Medium — Cited `applyMachineLayUp` is private; the public tool duplicates it

**[S]** `machinery-system.ts#applyMachineLayUp:1582` is a module-private `function` used only by the Night pass (`:526`). The public `lay_up_machine` handler (`tools/registry/machinery-logistics.ts:1136-1293`) independently stamps the same seams and posts the same 8,500-cent ledger entries (`:1236-1241`), with a comment explaining non-duplication. Two authorities for one mechanic can drift.

**Fix:** export a shared `layUpMachine(state, machineId, clock, catalog)` from `machinery-system.ts` and have both the tool and Night pass call it.

## F-03 — Medium — Tool accepts but ignores `daysUntilFreeze` and `fuelLitres`

**[S]** `layUpToolEntry.inputSchema` declares both (`machinery-logistics.ts:1131-1132`); the handler (`:1136-1293`) reads only `machineId`/`structureId`/`dry_run`. `daysUntilFreeze` appears only in the dry-run preview (`:1223`); `fuelLitres` is never read. **[S]** `lat.md/machinery-labor.md` describes fogging/fuelling as the point of lay-up, so the ignored fuel argument is a functional gap, not a cosmetic one.

**Fix:** implement both arguments (drain/fill to the requested litres; refuse when the countdown shows insufficient time) or remove them from the schema and fallback keys so the contract is honest.

## F-04 — Medium — Cold-exposure loss saturates after six nights

**[S]** `machinery-system.ts:1733` sets `loss = 0` when `exposureCount >= 6`; further freezing nights are free. Only fuel-regime or `winterExposureEligible` machines are exposed (`:1712-1713`), so idle implements left out never degrade past six nights.

**Fix:** use a small diminishing positive loss beyond night six and publish `coldExposureCount`/`remainingExposureNights`; extend eligibility to idle implements without a fuel tank.

## F-05 — Low — Lay-up can be applied to a busy machine

**[S]** The tool handler (`machinery-logistics.ts:1136-1214`) checks `ALREADY_LAID_UP`, covered shed, catalogue and funds but no active/reserved work-order guard; the Night helper does check busy orders (`machinery-system.ts:1598-1599`). An agent can lay up a machine still committed to work.

**Fix:** mirror the busy-order check in the tool and return `MACHINE_BUSY` with the order id.

## Confirmed working (not findings)

- `lay_up_machine` is registered with hand-written and fallback schemas — **[S]** `machinery-logistics.ts:1120-1135`.
- Real 8,500-cent balanced posting, through-year stamp, drained-sprayer seam and `MACHINE_LAID_UP` notice — **[S]** `machinery-system.ts:1496,1499,1619-1665`; `machinery-logistics.ts:1236-1241`.
- Protection enforced by `layUpProtectionActive`/`layUpCoverActive` — **[S]** `machinery-system.ts:1529-1553`.
- Covered-shed capacity and lay-up observation/enabling alert — **[S]** `machinery-logistics.ts:1164-1193`, observation views.

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
