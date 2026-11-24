# Honey farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent running **only bees and apiary products** can complete a 365-day season through FarmBench's public tool surface. v4 re-derives every v3 finding against current source; v1/v2/v3 folders, `CHANGELOG.md` and `lat.md/agent-readiness.md` were consulted so applied fixes are credited.

## Scope

- In scope: the single `manage_bees` registration and all routed actions, establishment/placement, stand-plan gate, colony management, pollination contracts, honey harvest/grade/extraction/storage/forage/standing, observation alerts, apiary invariants, NAV/cash.
- Out of scope: crop sales, cattle, poultry, greenhouse, household/succession. A crop field matters only where a pollination contract or bloom bonus needs one. Worker/extraction labour is a cost/capacity input (`prompts/06-honey-farmer.md` §5).

## Method

1. Read `prompts/06-honey-farmer.md` in full, the v3 honey README/findings, v1/v2 folders for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW` or `FIXED`-with-residual finding and confirmed the current symbol/line. Citations: `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Read `docs/reference/scripted-year-baseline.json`/`scripts/check-reference-year.ts` and `lat.md/validity-evidence.md` for HF-15.
4. **Runtime limit:** no new fixed-seed probe was run in v4; all claims are source/artifact-verified ("source-verified, runtime not re-probed"). No probe result is fabricated.

## Fresh bottom line

The apiary loop is **mechanically complete and agent-visible**: one `manage_bees` entry fans out to all actions; `establish`/`place` and the stand-plan gate name their enabling tool; observations carry `Observation.apiary`, apiary alerts and the `bees` lever; harvest mints a graded, chain-audited lot; and buyer standing is derived from settled contracts by default. Post-v3 work also closed **HF-18** — `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts`) is now state-aware (reads `state.apiary` by `colonyId`, reports live mite load, honey, withdrawal), and partially closed **HF-4** — winter survivors (`src/farmbench/engine/bees.ts:1221`) and the calibrated pollination fee (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:82`) are now live, though `surplusHoneyRevenueCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts:297`) remains unconsumed. **HF-15** is FIXED at benchmark level.

Still-open and re-confirmed: **HF-16 (Critical)** — a no-delivery pollination contract writes a 25% booking fee (`src/farmbench/engine/bees.ts:1346-1355`) but `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts:468-477` still requires `settlementCents === feeCentsPerHive × fulfilledColonies`, so a 1-hive no-field contract still fails the day-240 invariant; **HF-17** — grade applied at harvest and again at sale (`src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:145`, `:334`); **HF-7** — `waterL` still has no engine reader; **HF-6/HF-8/HF-9/HF-10** partial advisories; **HF-19** — `manage_bees` description still omits many routed actions.

Verdict: apiary is **operable and settled on seed 1**, but its one non-honey revenue line still hard-crashes the run when no crop field is delivered.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HF-1/HF-2/HF-3/HF-5/HF-11/HF-12/HF-13/HF-14 | Critical–Low | FIXED | Schemas, stand-plan gate, notices, apiary observation, reads, channel, placement, lever. |
| HF-18 | Low | FIXED | Treatment guard now derives state from `colonyId`. |
| HF-15 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no apiary band. |
| HF-16 | Critical | still-open | No-delivery pollination settlement fails `assertApiaryContracts`. |
| HF-17 | Medium | still-open | Honey grade applied twice at sale. |
| HF-4 | High | still-open (partial) | Winter/fee calibrated values live; surplus honey revenue still dead. |
| HF-6 | High | still-open | Pollination without delivered field still broken (tied to HF-16). |
| HF-7 | High | still-open | `waterL` written but never read. |
| HF-8/HF-9/HF-10 | High/Medium | still-open (partial) | Advisory grade/forage, oversupply, caller-set standing. |
| HF-19 | Low | still-open | `manage_bees` description omits routed actions. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Apiary quality, treatment guard, observation slice/alerts, lever |
| [stage-2-establishment.md](stage-2-establishment.md) | `establish` vs `place`, stand-plan gate, siting/forage |
| [stage-3-colony-management.md](stage-3-colony-management.md) | inspect/feed/water/treat/requeen/split/reposition, Varroa/winter |
| [stage-4-pollination.md](stage-4-pollination.md) | Offers/contracts, `pollinationFactor`, settlement and HF-16 |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest, grade/extraction/storage/forage/standing, capacity gates |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Honey lot to cash, buyer channels, oversupply/carryover, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — hard-stops a run or blocks the advertised tool surface; **High** — breaks a core apiary capability or misleads the agent; **Medium** — advisory/self-reported/mispriced economics; **Low** — drift/documentation/consistency.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
