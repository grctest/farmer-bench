# Stage 1 — Identity and terms (CRP)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `apply_grant` (`tools/registry/programs.ts:266-290`) is one registry entry in `programsToolEntries:248`; `enroll_crp` (`tools/registry/leases.ts:1634-1747`) is one entry in `leasesToolEntries` spread at `tools/registry.ts:169`; no placeholder flag; `TOOL_BY_NAME` asserts uniqueness at `registry.ts:636-640`. |
| Reachable | PASS | Both tools are `phase: 'M/A/E'` and non-placeholder; `availableToolsForState` (`registry.ts:715-734`) admits them without a special domain prerequisite. |
| Executed | PASS | `apply_grant` redirects `crp` to `enroll_crp` with `enrollingTool` and `eligibleParcels` (`:278-289`); `enroll_crp` writes `crp:<parcelId>` into `programsState.applications` (`:1679,1711`). |
| Effective | PASS | The advertised terms come from state: held parcels filtered by catalog `program_eligible` (`:267-277`) and calibrated contract/cap from `CALIBRATED_PROGRAMS.crp` (`calibrated-finance.ts:335-343`). |
| Observable | PASS | `get_programs` exposes CRP terms when enrolled (`observe.ts:1352-1373`); `apply_grant` exposes eligible parcels on redirect. Residual CR-04. |
| Settled | PASS | Night sweep described in stage 5. |
| Repeatable | NOT PROBED | No dispatcher probe authorized. |

**Trace.** Provider sees `apply_grant`/`enroll_crp` → dispatcher `invokeTool` → handler redirect/enrollment → `programsState.applications` → `crpRentalNight` at Night → ledger `cash`/`gov_payments` → `get_programs` read-out → invariants on Night close.

**Doc check (committed-artifact).** `lat.md/information-programs.md:25-32,69-75` describes the parcel-scoped CRP path and calibrated payment; it agrees with source. The stale `plan-prompts.md:63` claim is tracked as CR-05.

Runtime **not re-probed**; no runtime success claimed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **identity terms**, the current source is fully functional at the source-wiring level: `engine/programs.ts#crpEnrollmentEffects`, `tools/registry/leases.ts:1809`, `engine/finance/transfers-night.ts#crpRentalNight`, `tools/registry/programs.ts#get_programs`. The entity-level caveat (CR-01 (Enrollment quote uses a provisional rate, not the calibrated Night rate) CR-02 (No FSA-style acreage/deadline gates on CRP enrollment) CR-03 (Unknown catalog parcel passes the eligibility feature gate) CR-04 (CRP read-out is conditional and omits the once-guard)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
