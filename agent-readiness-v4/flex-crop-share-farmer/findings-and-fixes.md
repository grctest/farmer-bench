# Findings and fixes — flex and crop-share lease farmer (v4)

Severity-ranked, re-derived against current source. No v1/v2 scenario folder exists; all findings originated in v3 and are re-statused. "Probe" rows come from light seed-1 dispatcher calls; everything else is **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| F3 | High | still-open | FIXED | Native `settle_crop_share` schema accepts trigger args. |
| F4 | High | still-open | FIXED | Structure derived from agreement; fixed leases rejected. |
| F5 | High | still-open | FIXED | Flex/crop-share base rent skipped on obligation wall. |
| F6 | Medium | NEW | FIXED | In-season renewal day 185. |
| F7 | Medium | still-open | FIXED (residual) | Grazing lease materializes a field/parcel. |
| F8 | Low | still-open | FIXED | Seeded lease has `parcelId`. |
| F15 | Low | NEW | FIXED | Doc contradiction removed. |
| F9 | Medium | NEW | still-open | Improvement/early-termination helpers still dead. |
| F10 | Low | NEW | still-open | Notice/renewal deadlines still lack enabling tools. |
| F11 | Low | NEW | still-open | Acreage reports still not keyed to leased ground. |
| F12 | Blocker | still-open | PARTIAL | Floor enforced, 2/3 profitable; seed 1 negative, driver read-only. |
| F13 | Medium | NEW | still-open | Renegotiation expiry still inert. |
| F14 | Low | still-open | still-open | Dead wrappers unchanged. |

## F3 — High — FIXED

**Evidence (probe + source).** `settle_crop_share` now declares a hand-written `inputSchema` with `triggerCents` and `bonusSharePct` (`src/farmbench/tools/registry/leases.ts:668-701`); native tool schemas take precedence over the closed fallback (`src/farmbench/tools/registry.ts:378-397`). The handler consumes them into `leaseStructureSettlement` (`leases.ts:732-756`). Probe: a flex call with `triggerCents`/`bonusSharePct` returned `UNKNOWN_LEASE` (unknown id) rather than the v3 "additional properties" validation error. The minified fallback JSON still lacks these keys, but it is no longer the governing schema for this tool.

**Fix.** None. Optionally regenerate the fallback JSON for consistency.

## F4 — High — FIXED

**Evidence.** `settle_crop_share` resolves the agreement by `leaseId`, derives `structure = agreement.structure ?? 'fixed'`, and returns `VALIDATION_ERROR` unless it is `crop_share`/`flex` (`src/farmbench/tools/registry/leases.ts:704-727`). The docstring explicitly promises "fixed leases cannot be double-charged" (`:666-667`).

**Fix.** None.

## F5 — High — FIXED

**Evidence.** `upcomingObligationItems` now skips `flex`/`crop_share` agreements (`src/farmbench/engine/finance/obligations-night.ts:184`), and `payableLeaseInstallmentCents` returns 0 for those structures (`src/farmbench/engine/lease-engine.ts:250-226`). Phantom base-rent deadlines and payable-wall entries are gone.

**Fix.** None.

## F6 — Medium — FIXED

**Evidence.** On renewal the agreement now gets `noticeDay: LEASE_NOTICE_DAY`, `renewalDay: LEASE_NOTICE_DAY` and `noticeYearIndex/renewalYearIndex: clock.yearIndex + 1` (`src/farmbench/engine/lease-engine.ts:1104-1114`) — no `+365` day overflow past the 365-day horizon.

**Fix.** None. The duplicated day constants and dead `missedNoticeRecurrenceDay` from v3 F6 survive under F14.

## F7 — Medium — FIXED (residual)

**Evidence (probe).** `lease_pasture` now accepts `fieldId`/`leaseId`, records `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`, materializes or binds a field with `pastureAcres`/`forageKgHa`, and adds a leased parcel (`src/farmbench/tools/registry/leases.ts:564-655`). Probe: a per-AUM lease returned `OK`, `pastureFieldId:'F-002'`, `basis:'per_aum'`, two installments. Residual: the returned `parcelId` was the empty string when no field was bound (the `stringArgAny('parcelId')` empty string prevents the `?? 'GRAZING-…'` fallback at `:579-582`), so the new parcel key is blank. Cosmetic; the field and rent are real.

**Residual fix.** Normalize an empty `parcelId` to the generated `GRAZING-${leaseId}` before `createLeaseAgreement`.

## F8 — Low — FIXED

**Evidence.** The seeded lease is created with `parcelId: lease.id` (`src/farmbench/engine/scenario.ts:327-336,434`), so it now participates in renewal/parcel-rent updates (`lease-engine.ts:1115-1121`).

**Fix.** None.

## F15 — Low — FIXED

**Evidence.** `lat.md/validity-evidence.md:11` now states seeds 2–3 clear the floor and seed 1 is unprofitable; the self-contradictory "profitable on one / unprofitable on all three" pair is gone.

**Fix.** None.

## F9 — Medium — still-open

**Evidence.** `leaseEarlyTerminationCents` (`src/farmbench/engine/lease-engine.ts:447-473`) and `leaseImprovementCompensationCents` (`:474-500`) still appear only in `lease-engine.ts` (no tool or night caller). `terminate_lease` only flips `terminated` and drops scheduled items; no tool records improvement cost or posts compensation. Source-verified, runtime not re-probed.

**Fix.** Add a tool/action that records improvement cost in state and, on termination/renewal, calls these helpers and posts a balanced ledger entry; reject caller-fabricated compensation.

## F10 — Low — still-open

**Evidence.** `src/farmbench/engine/observe-alerts.ts:406-421` pushes `lease_notice` and `lease_renewal` deadlines with `enablingTool: null` (`:413,420`), while the `lease_rent` deadline names `get_upcoming_obligations` (`:432`). The agent sees a deadline with no action hint.

**Fix.** Pass `'give_lease_notice'` and `'get_lease_status'` as `enablingTool` at `:413` and `:420`.

## F11 — Low — still-open

**Evidence.** `acreageReportKey` (`src/farmbench/engine/programs.ts:682-694`) still keys `acreage_report:<year>:<crop>:<filedAcres>` with no `parcelId`/`leaseId`, and `file_acreage_report` validates only crop/acres/year. `lat.md/information-programs#Programs` still describes reports as keyed to leased ground.

**Fix.** Carry `parcelId`/`leaseId` on `FiledAcreageReport`, validate `filedAcres` against leased/owned planted acres, keep `acreageSpotCheck` as second defense.

## F12 — Blocker — PARTIAL

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 −478,835c, seeds 2/3 +945,707c/+1,469,650c; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` is enforced by `scripts/check-reference-year.ts`. `tenant_farmer` still calls only `get_financial_report` (`src/farmbench/runner/lifecycle-drivers.ts:874-880`). Tenant NAV logic in `scoring.ts` is unchanged. The "no profitable year / no floor" v3 claim is now partly obsolete but seed 1 (the prompt's fixed seed) still fails.

**Fix.** Resolve external cost/yield calibration for seed 1, then evolve `tenant_farmer` into a real lease/farm/settle/notice loop. Do not add arbitrary constants.

## F13 — Medium — still-open

**Evidence.** `expireRentRenegotiations` (`src/farmbench/engine/lease-engine.ts:1156-1179`) still exists, but producers store requests already decided: `community.ts:549-578` creates `pending` then flips to `refused`/`accepted` within the same call, and `land-auctions.ts:616-622` sets `status: offer.accepted ? 'accepted' : 'refused'` inline. No `pending` request survives for the 14-day expiry to act on.

**Fix.** Store `negotiate_lease`/community requests as `pending` with a decision deadline and let Night expiry apply accepted terms, or delete the expiry helper if instant decisions are intended.

## F14 — Low — still-open

**Evidence.** `flexLeaseRentCents` (only `lease-engine.ts`), `cropShareSettlementCents`/`leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` (only `leases.ts` + public barrels), and `storyCountyCashRentCentsPerAcre` (only `calibrated-finance.ts`) still have no engine callers. `lat.md/land-water#Leases` still names `settleLeaseAuction` where the public tool is `bid_on_land_auction`.

**Fix.** Wire or delete the dead helpers; correct the doc/tool name.

## v3 findings closed by applied fixes

F1, F2 (earlier pass), F3, F4, F5, F6, F7, F8 and F15 are verified closed (F7 with a cosmetic `parcelId` residual). F12 is partially closed by the enforced floor and 2/3 profitable seeds. F9, F10, F11, F13 and F14 remain open. No NEW or REGRESSED defects in v4.
