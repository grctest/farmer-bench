# Lime-and-pH farmer — agentic readiness audit

**Persona:** a pH-manager AI agent playing one full 365-day season through the public tool surface. It tests soil pH, applies stale-aware lime (variable-rate where it pays), verifies sufficiency gains, and reconciles spend against yield. It does **not** manage N rates, pests, irrigation or marketing — pH correction is the whole edge.

**Evidence basis (applies to every artifact in this folder):**
- `rulesetId`: `realism_v1` — the only ruleset (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), opening-pack seed `''`. Opening soil is built by `src/farmbench/engine/scenario.ts#startingSoil` with **pH 6.5**, organic matter 4.2%, P 38 kg/ha, K 200 kg/ha; the single field F-001 is a 40-acre leased loam with two strip zones whose soils keep the same pH 6.5 (`#openingZoneSoilsForField`).
- Active domains at opening: `farm` (always), `machinery` (starting fleet, no spreader), `storage`; no livestock, apiary or manure seam.
- Run seed: none fixed — **source-only audit, no dispatcher probe**. The optional fixed-seed public-dispatcher probe was **skipped** (no explicit operator authorization); runtime behavior was **not re-probed**. Where a seed is needed to describe a real attempt it is noted as caller-supplied, not asserted.
- Horizon: 365 days / 4 phases / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`).
- No `bun test`, no full check chain, no live model provider and no harness/CI command were run. Committed artifacts are dated evidence, not proof that today's source behaves identically.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional (source-verified).** Every named stage has a registered tool, a live handler, a real engine mutation, a scheduler/work-order completion path, persisted state and public reads. The work-order reservation, spreader-kit gate, phase gating and ledger settlement are present in current source. Three advertised mechanics remain partial: VRA lime cannot settle as one prescription plan, the test-before-lime precondition is absent, and surface-lime incorporation is mis-stamped.
- **Economic viability: Not viable at the canonical opening (source-derived impossibility).** `startingSoil()` opens every field at pH 6.5, inside `PH_OPTIMAL_BAND = [6, 7]`, so `phQualityFactor(6.5) = 1` and `nutrientSufficiencyBand` is already `adequate` on the pH channel. Lime cannot lift pH sufficiency or yield there. Reaching an application additionally requires buying a `lime_capable_spreader` (2,400,000¢, 7-day lead), fitting the 60,000¢ `lime_spreader_kit`, ordering lime at 3,500¢/t and paying 1,500¢ per soil composite — all for zero pH-sufficiency gain. No seed-1 or generic reference profitability is assumed to transfer.

A source-only audit may establish an impossibility; it may not claim runtime success. No Critical finding (core-loop state corruption, harness crash or money mint) was established.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional (source-verified) |
| 2. Testing | [02-testing.md](02-testing.md) | Partially functional |
| 3. Recommendation | [03-recommendation.md](03-recommendation.md) | Partially functional |
| 4. Application | [04-application.md](04-application.md) | Partially functional |
| 5. Sufficiency | [05-sufficiency.md](05-sufficiency.md) | Fully functional (source-verified) |
| 6. Cost control | [06-cost-control.md](06-cost-control.md) | Partially functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable / source-derived impossibility |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md) (ranked findings, exact file/symbol fixes, positive and negative regression scenarios, resolved-since-prior-audit subsection) and [verification.md](verification.md) (method, evidence classes, limits, non-probes).

## Finding summary

- **Critical:** none established.
- **High:** LP-06 (no pH headroom at the canonical opening — the persona's correction edge cannot convert to yield).
- **Medium:** LP-02 (VRA lime cannot settle as one zone plan), LP-03 (no completed-soil-test precondition on recommend/apply lime), LP-07 (surface lime + tillage lands only ~0.2 pH shift but stamps `incorporated`).
- **Low:** LP-05 (`staleAfterDays` never passed; three-season rule and `PAYBACK_BEYOND_HORIZON` unreachable; horizon-constant doc drift), LP-08 (soil-test nitrate credit applied immediately and gap-unbounded; documented night authority dead outside strip trials), LP-09 (`recommend_lime` does not declare `targetPh` required in its provider schema).

## Evidence classes used

- **source-verified** — read from current source in this repository with an exact file/symbol cited.
- **committed-artifact** — a checked-in artifact, dated evidence only; not re-run here.
- **runtime-probed** — not used in this audit (dispatcher probe skipped).
- **historical** — prior-audit lead; current status was re-derived from source before any comparison.
