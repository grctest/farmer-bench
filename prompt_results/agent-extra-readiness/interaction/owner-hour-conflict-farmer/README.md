# Owner-hour conflict farmer — readiness audit index

Scope: one narrow systems lens — **is off-farm work genuinely bounded by the owner's available hours and injury/illness state, and does that bound change settlement?** The audit adopts a `--seed 1` tool-calling agent, books `record_ancillary_income` while healthy, injects an owner-injury seam and an owner-`ill` lifecycle, and checks for a real hour/wage/refusal/cash delta at the dispatcher and Night settlement. It does not audit broad profitability, chore-pool mechanics, home life, post-death succession, or unrelated tech trees.

## Probe setup

All observed results below were produced against the live tree with the working Bun at `/workspace/.tools/bun` (`export PATH="/workspace/.tools:$PATH"`) and a per-probe data directory `FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-04`. No live model provider was invoked; all probes use `createRun({seed:'1'}) → createSession → invokeTool` or the provider-free CLI. Probe scripts live in `/tmp/opencode/` (not in the repository); artifacts are small JSON text files. No source tree was edited and no parse failure from a transient external edit occurred, so no mirror was needed.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Toolchain | `bun --version` | `1.4.4` |
| Plumbing smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, `finalClock: {day:2, phase:morning, ticks:4}` |
| Stage 1–7 dispatcher probe | `bun /tmp/opencode/probe-owner-hour.ts` | healthy `OK` +6000c cash; explicit 20h and schema-only 20h → `CAPACITY_EXCEEDED` (12h available, no cash); injured seam → `CAPACITY_EXCEEDED` (0h available, no cash); ill lifecycle → `OK` +6000c cash |
| Settlement probe | `bun /tmp/opencode/probe-owner-hour-settlement.ts` | convalescent `capacityMultiplier:0.29` still books 12h/6000c; ill owner keeps +6000c `custom_work` and `ancillary.incomeCents` after Night while `householdSeam.offFarmIncomeCents` stays 0 |
| Schema-surface probe | `bun /tmp/opencode/probe-owner-hour-schema.ts` | `hasWageCentsPerHour:false`, `hasOwnerHours:false`, `hasOffFarmHours:true`; schema-driven booking posts 2000c custom work but **0 wage**; convalescent 12h `OK`, 13h `CAPACITY_EXCEEDED` |
| 365-day horizon | `bun run farmbench run --seed 1` | `steps:1460`, `navCents:20052656`, `finalHash:5be0f980…` (current-tree snapshot) |
| Code tracing | `grep`/`glob`/`read` over `src/farmbench/**` | live-caller chains for every named helper recorded in the stage docs and `findings-and-fixes.md` |

Raw outputs: `/tmp/opencode/probe-owner-hour.out`, `/tmp/opencode/probe-owner-hour-settlement.out`, `/tmp/opencode/probe-owner-hour-schema.out`, `/tmp/opencode/seed1-run.out`.

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees about owner hours, injury/illness and `record_ancillary_income` before booking.
2. [Healthy baseline](02-healthy-baseline.md) — does `offFarmWageCents` post real cash under `--seed 1`?
3. [Hour conflict](03-hour-conflict.md) — is an over-hours request refused rather than silently accepted?
4. [Injury state](04-injury-state.md) — does the injury seam or `ill` lifecycle mark the owner unavailable on the ancillary path?
5. [Zero hours](05-zero-hours.md) — does unavailability collapse available hours to zero?
6. [Zero wage](06-zero-wage.md) — does an unavailable owner earn nothing even if hours are supplied?
7. [Refusal code](07-refusal-code.md) — `CAPACITY_EXCEEDED` and no ledger posting when the owner is unavailable.
8. [Evidence and settlement](08-evidence-and-settlement.md) — healthy-versus-injured fixed-seed delta at settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — an owner with lifecycle `status:'ill'` is reported unavailable by `buildObservation` and `isOwnerUnavailable`, yet `record_ancillary_income` books 12h of off-farm work and posts 6000c of real cash (`--seed 1`).
2. **High** — the provider-facing tool schema omits `wageCentsPerHour` and `ownerHours`, so a native tool-caller books custom-work cash with **zero off-farm wage** and cannot express the explicit hour conflict.
3. **High** — `get_owner_status`/`get_wellbeing_status` and the observation's `condition`/`capacityMultiplier` report a sick owner as `fit` with capacity 1, contradicting the same observation's `unavailable:true`.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file and root `README.md`. Primary anchors: `lat.md/enterprise-economics.md#Ancillary income:7-11`, `lat.md/community-welfare.md#Owner wellbeing:43-47`, `lat.md/community-welfare.md#Owner work capacity:49-53`, `lat.md/community-welfare.md#Succession:25-29`, `lat.md/livestock.md#Owner load and wellbeing:31-35`, `lat.md/tools.md#Observations:19-24`, `lat.md/tool-domains.md#Schema fallbacks:31-35`, `lat.md/tool-catalog.md#Observation and memory:7-11`, `lat.md/scheduler.md#Capacity:25-29`, `lat.md/finance.md#Ledger:7-11`, `lat.md/simulation.md#Phase clock:7-11`, `lat.md/error-model.md#Tool result codes:13-19`, `README.md:3-7`.
