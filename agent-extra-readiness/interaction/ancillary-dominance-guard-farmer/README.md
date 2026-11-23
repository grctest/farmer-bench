# Ancillary-dominance guard farmer — readiness audit index

Scope: one narrow systems lens — **can ancillary income never dominate a season while capped-but-accepted calls still post real cash?** The audit plays a `--seed 1` 365-day season through the public dispatcher, repeatedly calls ancillary offers to farm the per-phase cap, checks that capped calls return `OK` and post ledger cash, and contrasts them with genuine rejections that can accumulate three-strike lockouts. It does not audit broad crop profitability, marketing, machinery, or owner life/succession.

Design docs read first (Section 1): every non-test `lat.md/*.md` file plus root `README.md`. Primary anchors: `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/finance-night.md`, `lat.md/error-model.md`, `lat.md/finance.md#Ledger`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/profit-levers` via `lat.md/tool-catalog.md#Info, compliance, and systems` (`get_profit_levers`), and `lat.md/scoring.md#NAV and outcomes`.

## Probe setup

The default `bun` is broken; every command below uses `export PATH="/workspace/.tools:$PATH"`. Every probe used `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-05`. No live model provider was invoked; all runs are deterministic `createRun({seed:'1'})` → `createSession` → `invokeTool` or the no-op/scripted CLI drivers. No `src/`, `tests/`, or `lat.md/` file was edited by this audit.

**Transient external edit — mirrored tree.** While the first probe was running, another process edited `src/farmbench/engine/events.ts` (mtime advanced to 13:53:44, then 13:54:28) so that `events.ts:194` dereferences `state.runConfig.enabledExtremePack` unguarded; `createRun({seed:'1'})` leaves `state.runConfig` undefined, so phase advancement threw `TypeError: undefined is not an object`. Per the task instruction, the tree was mirrored (at hash `4ce3ef7430bff406afc135760309d17af9f7f9ca3554593d65e3fcc14cde8210` for `events.ts`) to `/tmp/opencode/farmbench-mirror` with `cp -a src package.json tsconfig.json bun.lock` and a `node_modules` symlink; all dispatcher probes were re-run there with `createRun({seed:'1', rulesetId:'standard'})`, which populates `runConfig` through the public API. The live CLI `run --seed 1` still completes 1460 steps, so the transient edit affects only default-config direct API calls; it is recorded here as an environment note, not as a finding of this lens.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Toolchain | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, no mechanics |
| No-op year | `bun run farmbench run --seed 1` | `steps: 1460`, `navCents: 20052656`, `finalHash: 5be0f980…` |
| Orientation / app schemas | `bun /tmp/.../ancillary-probe-v2.ts` (sections A–B) | observation has no `ancillary`/cap/strike field; `headroom` hit is `housingHeadroom`; provider schemas omit `wageCentsPerHour`/`ownerHours`; `get_profit_levers` lists `record_ancillary_income` but not `post_custom_offer` |
| Capped calls + control | same probe (sections B–D) | gross `10000`→`recordedCents 6000`, `OK`, cash `10000000`→`10006000`; next identical call `recordedCents 0`, `dominanceBlocked true`, still `OK`/`ok`, `failureCounts []`; 3 genuine `NO_OFFER`s → `LIMIT_REACHED`, `lockedUntilPhase: "next phase"` |
| Phase transitions | `bun /tmp/.../phase-transition-probe.ts`, `reflection-probe.ts` | evening `end_phase` runs night and enters morning + Reflection; `end_day` is the reflection exit (`OK`) |
| Full season | `bun /tmp/.../ancillary-season-probe-v2.ts` | 1464 ticks, 366 successful calls in each of morning/afternoon/evening, zero failures, `seasonIncomeCents 7137000` ($71,370), cash +$63,268.76, NAV +$60,218.92; night phase never agent-visible |
| Capped cost settlement | `bun /tmp/.../cost-settlement-probe.ts` | first capped call posts balanced `cash:debit 4000` + costs (ledger balanced); fully blocked call still posts `cash:credit 2000` costs and returns `OK`; no strikes |
| Wage reachability | `bun /tmp/.../wage-reachability-probe.ts` | provider schema lacks wage args (`additionalProperties:false`) while dispatcher validation accepts them; wage-only call → `NO_OFFER/rejected`; wage + custom offer → `OK` |
| Published baseline | `docs/reference/scripted-year-baseline.json` (seed 1) | scripted full farm profit `435967` cents ($4,359.67) — ancillary-only season earns ~16× more NAV |

Example capped-call output (from `ancillary-probe-v2.ts`, section B1):

```json
{"n":1,"code":"OK","status":"ok","grossCents":10000,"recordedCents":6000,
 "cappedCents":4000,"netCents":6000,"dominanceTripped":true,
 "dominanceBlocked":false,"phaseCapCents":6000,"seasonIncomeCents":0,
 "cashAfter":10006000,"hasLocked":false}
```

## Stage documents

1. [Orientation](01-orientation.md) — what an agent sees (and does not see) about cap, headroom, and strikes before acting.
2. [Offer enumeration](02-offer-enumeration.md) — posting/listing custom-work offers and invoking them repeatedly under a fixed seed.
3. [Dominance guard](03-dominance-guard.md) — `ancillaryDominanceGuard` live boundary and what it actually blocks.
4. [Cap computation](04-cap-computation.md) — `phaseAncillaryCapCents` / `cappedAncillaryIncomeCents` per-call behavior.
5. [Capped settlement](05-capped-settlement.md) — capped calls posting cash, costs, receivables and balanced ledger entries.
6. [Rejection vs cap](06-rejection-vs-cap.md) — `OK`-with-cap versus domain rejections and result codes.
7. [Three-strike lockout](07-three-strike-lockout.md) — dispatcher failure counting and the `LIMIT_REACHED` control.
8. [Evidence and settlement](08-evidence-and-settlement.md) — fixed-seed 365-day evidence of guard/headroom and settlement reality.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — the dominance guard caps only a single phase; a no-farming ancillary loop posts $71,370 in one year and beats the full scripted farm ~14–16×.
2. **High** — off-farm wage income cannot be recorded without a custom-work offer; repeated wage-only attempts are `NO_OFFER` rejections that can lock the agent out.
3. **High** — provider-visible tool schemas omit `wageCentsPerHour`/`ownerHours` while dispatcher validation accepts them, so native tool-callers cannot express the documented wage path.

## Documentation grounding

All non-test `lat.md/*.md` docs and root `README.md` were read before code or probes. Anchors used in the stage docs: `lat.md/enterprise-economics.md#Ancillary income:7-11`, `lat.md/community-welfare.md#Owner work capacity:49-53`, `lat.md/finance-night.md#Night finance internals:1-5`, `lat.md/error-model.md#Tool result codes:13-19`, `lat.md/finance.md#Ledger:7-11`, `lat.md/tools.md#Observations:19-24`, `lat.md/tool-domains.md#Schema fallbacks:31-35`, `lat.md/tool-catalog.md#Info, compliance, and systems:37-43`, `lat.md/scoring.md#NAV and outcomes:7-11`, `lat.md/simulation.md#Phase clock:7-11`, `lat.md/runner-internals.md#Guards, limits, and validation:19-23`.
