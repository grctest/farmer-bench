# Irrigation pivot — entity readiness audit index

One standalone FarmBench individual-entity audit: the `irrigation_pivot` machine ("Irrigation pivot (installed per field)"). Source-only; no dispatcher/agent run was performed.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially supported** — catalog identity, 12,000,000¢/28-day new acquisition with `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`, work-order irrigation water balance, generic wear/service/breakdown/repair, generic resale/auction/NAV and the field winterisation deadline are live; the pivot-specific capability, installed-field binding, burst-pipe physical gate and irrigation calibration are dead or cosmetic. |
| Economic viability | **Not verifiable** — no runtime-probed profitable path. A source-derived bound (§stage-12) shows 12,000,000¢ capital plus a 25% resale haircut dominating any plausible single-field water-stress yield gain. |

## Persona and evidence boundary

- Seed **3** (the only seed with a published profitable reference year), ruleset **`standard`**, opening **`standard`** (`CANONICAL_OPENING_ID`), horizon **365 days / 4 phases per tick** (day 1 → 365, `TICKS_PER_CROP_YEAR = 1460`).
- All claims below are **source-verified** (direct reads of current `src/farmbench/**` and the non-test `lat.md/**` docs named in the prompt) or **committed-artifact** (dated README/CHANGELOG statements). There is **no runtime-probed** claim: dispatcher probes, `bun test`, the full check chain and live providers were not run. Prior audits were not used for status.
- A helper, constant, state field or notice without a live caller is not counted as an implemented loop; such items are called out explicitly (notably `applyBurstToField`).

## Seven-gate summary

| Gate | Result | Reason |
|---|---|---|
| Exposed | Pass | One registry entry per tool; `TOOL_REGISTRY` asserts unique names; provider schemas carry handler keys. |
| Reachable | Pass (generic) | `availableToolsForState` admits machinery/field-work tools by phase; cash/catalog gated by handlers. |
| Executed | Pass (generic) | `invokeTool` → `validateToolArgs` → `normalizeToolArgKeys` → handler → state; scheduler/Night run. |
| Effective | **Fail (pivot-specific)** | `irrigate_run`/`winterise_irrigation` capabilities are never read; water effect comes from water rights + any bound machine. |
| Observable + recoverable | Partial | Deadline/breakdown/refuel/service alerts exist; installed field and burst-active state are not published by the pivot path. |
| Settled + durable | Pass | Ledger postings, `finance.cashCents`, machinery resale in NAV, invariants on every tick. |
| Repeatable + economical | Partial / Not verifiable | Generic second-season state persists; no auditable profitable pivot path. |

## Findings count

Critical 1 · High 3 · Medium 5 · Low 1. See `findings-and-fixes.md` (IP-01 … IP-10) for exact fix symbols and positive/negative regression scenarios.

## Stage documents

1. `stage-1-identity-catalog-acquisition.md` — catalog identity, tier, new-only purchase, lead time, used/lease refusal, `get_machinery_status`.
2. `stage-2-work-enabled-compatibility.md` — `irrigate_run`/`winterise_irrigation` capabilities, field binding, wrong-field irrigation.
3. `stage-3-field-conditions.md` — trafficability, saturation, frost, wear multiplier, fuel burn.
4. `stage-4-settings-calibration.md` — calibration kinds, application rate, uniformity, over-application.
5. `stage-5-operation-capacity-buffers.md` — yard tank, diesel quote, bulk tiers, reserve, integer economics.
6. `stage-6-wear-service-breakdown.md` — 100 h / 500 km, maintenance cost, hazard cap, breakdown downtime, recovery.
7. `stage-7-repair-parts.md` — repair quote, downtime, parts delay, express/yard, NAV, burst repair.
8. `stage-8-winter-layup-cold-start.md` — lay-up cost, Night invocation, missed-deadline burst, cold start/exposure.
9. `stage-9-enterprise-interaction.md` — field water balance → waterStress/ET → yield; contractor fallback.
10. `stage-10-resale-auction-nav.md` — resale, auction, commission/transport/relist, lien gate, NAV.
11. `stage-11-failure-modes-recovery.md` — rejection codes, rollback, next enabling tools, harness safety.
12. `stage-12-profit-invariants-repeatability.md` — 365-day reconciliation, second season, invariants, scoring.

`verification.md` records the exact read set, the claim-label ledger and what was not run.
