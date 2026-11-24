# Small-ruminant sheep / lamb farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can buy sheep, pasture and house them, breed/lamb, shear, run hoof/parasite/guardian chores, and sell wool/lamb/culls over a 365-day season. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: species-specific husbandry (chores, routine procedures, shearing, herd work, FEC drench), grazing/pasture, predation/guardian dogs, forage, welfare/health, product sales and NAV/profit (`prompts/12-small-ruminant-sheep-lamb-farmer.md` §3).
- Out of scope: dairy, poultry, apiary and processing tech trees except where they supply feed or a sheep sale path; home life/succession.

## Method

1. Read `prompts/12-small-ruminant-sheep-lamb-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed. Full-season probes were not re-run; a light seed-1 probe confirmed relevant tool registration. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` / `docs/reference/scripted-year-baseline.json` for the profitability finding.

## Fresh bottom line

The sheep branch is **reachable end to end and money-correct**: all v1 blockers (F1–F7) and most v2 findings remain fixed (unique notice ids, expressible schemas, no buy→weigh→cull exploit, one wool clip per year, genuine lamb lots, completable hoof-trim, guardian dogs, corrected overstocking sign). The post-v3 adult-purchase birth-date fix (`src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate`) makes buying breeding-age ewes invariant-safe, and the published reference flags are now verified bidirectionally (2/3 profitable, seed 1 unprofitable).

Genuinely **still-open**: a bought flock still starts with zero feed/water reserves and a 5.5% shortfall-mortality rate applied four times per day (`src/farmbench/engine/livestock.ts:236-237`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:1166`, N3); rotational grazing remains a dead branch — no paddock creation tool and no `paddockId` in advertised schemas (`input-schema-fallbacks.ts:264`, F8/N4); sheep orientation remains thin (F11); skill/cost/procedure gates remain partial (F12); forage/advisory fields and duplicate predator constants remain (F16); and two wool-yield constants persist (F4 residual). No REGRESSED defects.

Verdict: the species-specific loops work and settle, but buy-side starvation and un-creatable paddocks are the two material defects that still shape a sheep year.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | S1 | FIXED | Same-day input orders no longer crash (`uniqueNoticeId`). |
| F2 | S1 | FIXED | `buy_livestock` schema exposes `species`/`head`. |
| F3 | S1 | FIXED | Buy→weigh→cull valuation exploit closed. |
| F4 | S1 | FIXED | One wool clip per flock-year (S3 residual: two yield constants). |
| F5 | S1 | FIXED | Genuine lamb lot minted by `process_livestock`. |
| F6 | S2 | FIXED | Hoof-trim herd-work session completable. |
| F7 | S2 | FIXED | Guardian-dog chore reachable. |
| F8 / N4 | S2 | still-open | Grazing tools exist but no paddock creation or `paddockId` schema. |
| F9 | S2 | FIXED | Overstocking condition penalty sign corrected. |
| F10 | S2 | FIXED | Feed/water record care (deeper trap = N3). |
| F11 | S3 | still-open | Thin sheep orientation; alerts name no enabling tool. |
| F12 | S3 | still-open | Skill gate inert; per-head costs; partial species gate. |
| F13 | S3 | FIXED | Vaccine cold chain gates outcome (residual: hard-coded seed). |
| F14 | S3 | FIXED | Housing capacity at purchase. |
| F15 | S3 | FIXED | Processor capacity enforced; adult/age purchase supported. |
| F16 | S3 | still-open | Advisory forage, duplicate predator constants, write-only fields. |
| N1 | S3 | PARTIAL | Drench withdrawal disclosed (residual: cull standstill gate). |
| N2 | S3 | FIXED | `manage_predation install` control id documented. |
| N3 | S2 | still-open | Bought flock starves before feed can arrive. |
| CROSS | — | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no sheep-specific band. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Herd/species/welfare status, care-due, predator alerts |
| [stage-2-acquisition.md](stage-2-acquisition.md) | `buy_livestock`, feed/minerals, grazing lease, housing |
| [stage-3-registration-and-chores.md](stage-3-registration-and-chores.md) | Detail registration, species chores, feed/water, husbandry |
| [stage-4-routine-procedures.md](stage-4-routine-procedures.md) | Tagging/hoof/dental/dehorn, gates and costs |
| [stage-5-health-and-shearing.md](stage-5-health-and-shearing.md) | Vaccination, withdrawal, FEC drench, shearing, heat relief |
| [stage-6-predation-and-pasture.md](stage-6-predation-and-pasture.md) | Guardian controls, rotation/grazing, stocking, forage |
| [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) | Wool/lamb/cull sales, processor capacity, published flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **S1** — crash, exploit, or economic validity destroyed. **S2** — advertised sheep action is a dead end or kills the enterprise.
- **S3** — visibility, calibration or documentation gap.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.
