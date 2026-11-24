# Forage-and-hay enterprise farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether a hay/forage agent — standing hay and baled lots, weather-driven curing, storage spoilage, lab results and a head-day feed budget — can run a coherent 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their fixes re-verified against source, not copied.

## Scope

- In scope: the seven stages of `prompts/23-forage-hay-enterprise-farmer.md` §3 — orientation, establishment, cutting, curing/baling, budget/labs, sale or home use, profit; forage work orders, nightly cure/spoilage, lab turnaround, `sell_forage`, ration consumption and fixed-seed economics.
- Out of scope: dairy/beef marketing, grain marketing, home life and succession. A small home herd is considered only where hay is consumed.

## Method

1. Read the prompt in full, the v3 folder, v1/v2 for reference, `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation). `lat search` returned nothing (no LLM key); direct doc reads and `lat locate` were used.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding and confirmed the current symbol/line (forage engine, markets, letters, activation, schemas, reference baseline).
3. Follow-up after the intervening commit: re-verified the reference artifact, the bidirectional profitability-flag checks, and every still-open finding against current `src/...`; no still-open finding was closed by the landed change set.
4. **Runtime limit:** no new fixed-seed dispatcher probe was run; findings are "source-verified, runtime not re-probed". No probe result is fabricated. Committed artifacts are used as artifact evidence.

## Fresh bottom line

The forage enterprise remains **physically and economically reachable end-to-end**: work orders activate and settle, `sell_forage` posts real cash, spoilage consumes kilograms, lab results resolve on a shared latency, and the cover allowance derives from the winter ration table. One post-v3 fix closed a v3 residual: **F3** (lab-report letter routed to a non-existent tool) is now handled by a letter action dispatcher that calls `testForageLot` (`src/farmbench/tools/registry/letters.ts:33-40`). **N2**'s benchmark half is only PARTIAL: seeds 2–3 are profitable and seed 1 is unprofitable, with published flags verified bidirectionally (`docs/reference/scripted-year-baseline.json:14-44`, `scripts/check-reference-year.ts:13,40-55`), and no forage-only 365-day band exists.

Still open: **S6a (High)** — lab `testedRfv` revalues inventory book value but is never copied onto the inventory lot, so `sell_forage` still reads RFV 100 and ignores the test (`src/farmbench/engine/forage.ts:374-381`, `src/farmbench/tools/registry/markets.ts:495`); **F1 (High)** — a blocked bale still completes the work order silently with no lot and no notice (`src/farmbench/engine/forage.ts:552-560`); **S7/S8 (Medium)** — `grass_hay`/`corn_silage` remain in `FORAGE_CROPS` but not in the plantable catalog, and mow scheduling has no forecast/cure gate; **F2/F4/N1 (Low)** — catalog-wide capability gate, unsynced forage-lot quantity after sale, and two divergent hay seams. No NEW or REGRESSED defect found.

Verdict: the loop settles real money, but quality-to-cash and failure-visibility are still incomplete — a tested low-RFV lot and an unready windrow both fail silently in ways an agent cannot see.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1 | Blocker | FIXED | Forage work orders activate and settle into windrows. |
| S2 | Blocker | FIXED | `advanceForageNight` runs on owner-only and hired nights. |
| S3 | Blocker | FIXED | `sell_forage` settles hay/silage cash with real lot consumption. |
| S4 | High | FIXED | Forage early-return in crop-completion; no settlement failures. |
| S5 | High | FIXED | Spoilage consumes `quantityKg` and the linked inventory lot. |
| S6a | High | still-open | Lab RFV changes book value only; `sell_forage` ignores it. |
| S6b | Medium | FIXED | Lab letter uses shared `FORAGE_TEST_TURNAROUND_DAYS`. |
| S7 | Medium | still-open (partial) | Two `FORAGE_CROPS` ids unplantable; lever gate misses bare-field mow. |
| S8 | Medium | still-open (partial) | No forecast gate; seed-1 cure never reaches 18% target. |
| S9 | Medium | FIXED | Cover allowance derived from winter ration table. |
| N1 | Medium | FIXED (residual) | Both hay seams sellable; mechanics still diverge. |
| N2 | High | PARTIAL (benchmark) / still-open | Seed 1 unprofitable, seeds 2–3 profitable; no forage-specific full-season baseline. |
| S10a/S10b | Medium | FIXED | Forage lever, fallbacks and status publish bands/cure advice. |
| N3 | Low | FIXED | `undefined` args stripped before hashing. |
| F1 | High | still-open | Bale work order can complete with no lot and no notice. |
| F2 | Low | still-open | Capability gate uses catalog-wide machines. |
| F3 | Low | FIXED | Lab-report letter now routes to `testForageLot`. |
| F4 | Low | still-open | Forage lot `quantityKg` not synced after sale. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `manage_forage status`, fields, weather, profit levers |
| [stage-2-establishment.md](stage-2-establishment.md) | Establishment — plant eligible forage, `FORAGE_CROPS` bands |
| [stage-3-cutting.md](stage-3-cutting.md) | Cutting — mow work orders, weather gating |
| [stage-4-curing-and-baling.md](stage-4-curing-and-baling.md) | Curing/baling — nightly cure, spoilage, lot minting, F1 |
| [stage-5-budget-and-labs.md](stage-5-budget-and-labs.md) | Budget/labs — cover days, latency, RFV-to-price, S6a/F3 |
| [stage-6-sale-or-feed.md](stage-6-sale-or-feed.md) | Sale/use — `sell_forage`, `mix_tmr`, lot consumption, F4 |
| [stage-7-profit.md](stage-7-profit.md) | Profit — enforced benchmark floor, forage evidence gap |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Blocker** — loop cannot complete.
- **High** — major mechanic wrong/inert or profitability blocked.
- **Medium** — uncalibrated, misleading or doc mismatch.
- **Low** — robustness/realism/polish.
- Status: **FIXED** verified closed in current source/artifacts; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
- **PARTIAL** = benchmark/partial fix landed with a named residual; treated as still-open for readiness.
