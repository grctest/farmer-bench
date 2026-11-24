# Findings and fixes — custom-hire operator (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = revenue never settles or business not modelled; **High** = core economics/agent-facing info wrong; **Medium** = localised wiring/UX/consistency; **Low** = calibration/trap/stale metadata/missing evidence. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4.

---

## F2 — Critical — still-open (partial) / F9 Medium — No sell-side demand pipeline

**Current evidence.** `post_custom_offer` writes a real offer seam (`src/farmbench/tools/registry/finance.ts:1673-1718`), and when offers exist `record_ancillary_income` enforces `offerId`/`NO_OFFER`/`LICENCE_REQUIRED` (`:1769-1819`). But the opening seeds no offers, and when the offer table is empty `rateCents`/`units` still fall back to caller input (`:1820-1825`). A source search finds only `post_custom_offer` — no `quote_custom_job` or `accept_custom_job` tool. Source-verified, runtime not re-probed.

**Exact fix.** Seed neighbour-authored offers with published rate/units/deadline/licence; add `quote_custom_job`/`accept_custom_job` that settle only against accepted jobs; remove the caller rate/units fallback and require `offerId` in the schema (also closes NEW-5).

## NEW-1 — High — still-open — Owner-hour guard skippable

**Current evidence.** `src/farmbench/tools/registry/finance.ts:1838` now defaults `ownerHours = units + offFarmHours`, but the guard at `:1839-1844` still fires only when `input['ownerHours'] !== undefined || offFarmHours > 0 || !ownerAvailable`. Omitting `ownerHours` with `offFarmHours = 0` and an available owner still bypasses `ownerHourConflict` entirely. Source-verified, runtime not re-probed.

**Exact fix.** Compute owner hours unconditionally from `units + offFarmHours` (or a published per-unit hours table), call `ownerHourConflict` before gross, and allow only a bounded explicit override that reports the exceeded hours. Regression: a no-`ownerHours` call with excessive units is rejected or scaled.

## NEW-2 — Medium — still-open — `get_contractor_market` shows unadjusted quotes

**Current evidence.** `src/farmbench/tools/registry/machinery.ts:856-868` returns raw `contractorWeekQuote` values per week; the booking path applies `applyContractorBookings` + `reputationAdjustedContractorCapacityPct` via `contractorAdjustedRemainingPct` (`:212-224`, `:1098`, `:1182-1184`). The read tool now adds `contractorScore` (`:877-878`) but still not post-booking remaining capacity/rate. Source-verified, runtime not re-probed.

**Exact fix.** In `get_contractor_market`, call `contractorAdjustedRemainingPct(quote, contractorContext(state, service, week))` and report `remainingCapacityPct`/`quotedRateCents` from the result, keeping the raw base rate separately labelled.

## NEW-3 — Medium — still-open — Standing/reputation does not reach future quotes

**Current evidence.** `src/farmbench/tools/registry/finance.ts:2091-2099` still calls `adjustReputation(working, clientId, -standingHit, ...)` with the raw neighbour id when a job is late/failed; community tools use `neighbourReputationKey(id)` (`src/farmbench/engine/community.ts#neighbourReputationKey`) and `adjustNeighbourStanding`. No custom-work revenue action adjusts the `contractor` counterparty score that scales capacity. (The buyer-side `hire_contractor` path does adjust contractor reputation at `machinery.ts:1392,1477`, but that is a different flow.) Source-verified, runtime not re-probed.

**Exact fix.** On a late/failed job, call `adjustNeighbourStanding` and write reputation under `neighbourReputationKey(clientId)`; add an explicit `contractor` reputation delta for honoured/cancelled/failed custom work so `reputationAdjustedContractorCapacityPct` moves.

## F18 — Medium — PARTIAL (benchmark) / still-open (driver) — No full-season service evidence

**Current evidence (partial benchmark half).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit. A committed `custom_hire` mechanic scenario records `record_ancillary_income OK` with +6,000¢ profit and balanced ledger (`:299-316`). Source/artifact-verified, runtime not re-probed.

**Current evidence (open half).** `src/farmbench/runner/lifecycle-drivers.ts:875-882` still implements `custom_hire_year` as a `runPhaseLoop` calling only `get_financial_report` daily; no custom-hire 365-day baseline artifact exists. F13 also remains: the canonical opening still seeds the full `starting_fleet` (v3: ten machines) rather than a lean service operator.

**Exact fix.** Implement a real service driver (quote/book/perform jobs, post ancillary income within caps), publish a three-seed custom-hire baseline, and add a `custom_hire_operator` opening with 1–2 machines and reduced cash.

## NEW-5 — Low — still-open (partial) — Description vs empty-table fallback

**Current evidence.** The `record_ancillary` description now says "custom work names a posted offer" (`src/farmbench/tools/registry/finance.ts:1730-1731`), which is more accurate than v3's unconditional `NO_OFFER` promise, but the empty-table fallback at `:1820-1825` still lets an agent settle arbitrary caller-supplied rate/units. Source-verified, runtime not re-probed.

**Exact fix.** Remove the fallback and require `offerId`/listed terms unconditionally (preferred; same as F2), or make the description explicitly state the self-report behaviour when no offers exist.

## Fixed paths preserved (v3 FIXED, re-verified where cheap)

F1 capped settlement returns `OK` (`finance.ts` balanced ledger + cap in `data.cappedCents`); F3 cumulative phase cap and dominance guard; F4 late liability to `losses`; F5 `get_contractor_market`/`get_machinery_status`/`get_competitors`/observation contractor block; F6 `contractorContext` + `contractorAdjustedRemainingPct`; F7 `share_equipment` credit; F8 fuel/wear/hours; F10 levers; F11 `ENABLING_TOOL_REQUIRED`; F14 `UNKNOWN_NEIGHBOUR`; F15 negative-margin `OK`; F17 25% cancellation; N1 unique booking ids; N3 margin helper.

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

NEW-1, NEW-2, NEW-3, F2/F9, F13 and F18 driver half were re-read after the commit and remain open. Caveat: `ownerHours`, `offFarmHours` and `wageCentsPerHour` were added to `src/farmbench/tools/input-schema-fallbacks.ts:126,250-252`, improving discoverability, but `src/farmbench/tools/registry/finance.ts:1838-1844` still calls `ownerHourConflict` only when `ownerHours` is supplied, `offFarmHours > 0` or the owner is unavailable. Wage-only work and season caps did not add sell-side demand.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **NEW-4** — the `@intentional-unwired` marker is no longer present on `ancillary-income.ts`.
- **F18** (benchmark half only PARTIAL) — seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally; no service-specific band and the driver half remains open.
- **NEW-5** (description half) — softened wording; the underlying fallback remains.
- No other v3 `still-open`/`NEW` custom-hire finding changed status; F2/F9, NEW-1/2/3, F13 and F18 driver half remain open. No NEW or REGRESSED defect found.

## Recommended fix order

1. NEW-1 → F2/F9 → NEW-5 (enforce hours and real demand; remove self-report).
2. NEW-3 → NEW-2 (make standing affect quotes; align read/book capacity).
3. F18 driver + F13 opening (lean fleet, real service driver, three-seed baseline).
4. Preserve all FIXED money paths and their regression tests; profitability calibration remains external.
