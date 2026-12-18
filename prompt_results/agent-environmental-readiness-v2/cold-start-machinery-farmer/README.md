# Cold-start machinery — agent-readiness audit (re-audit)

Prompt 45. Lens: cold-weather machinery failure; keeping summer-fuelled diesel equipment usable
through freezing months. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface, with no live model provider.

**Verdict: READY-WITH-GAPS.** The cold mechanics are genuinely live, not cosmetic: freezing weather
raises the rolled breakdown probability, multiplies wear, charges overnight cold-soak condition
loss, and a binding-time gate can refuse summer diesel outright. But three High-severity seams make
the "cold-start edge" much cheaper and noisier than the design implies: the cold uplift is rolled on
every worked phase rather than per start, a 1 L winter top-up flips a tank-wide boolean to full
protection, and a full tank in freezing weather now deadlocks (`COLD_START_REFUSED` → `refuel` →
`TANK_FULL`) because the uncommitted remediation removed the winter-grade swap that HEAD had. The
wear multiplier is still 8× the warm factor (not the advertised 4×), the risk is temperature-blind,
and the 365-day cold-start evidence row is a one-day condition swap labelled as a full-season run.

## Re-audit basis

- This run is static only. **No runtime probe was executed**: no `bun test`, no `bun run check`, no
  season simulation (operator compute limit). Every conclusion below is read from `src/`, `lat.md`
  and the tool registry in this checkout.
- The previous report in this folder was used as the baseline for finding-by-finding disposition.
- The repo carries uncommitted remediation changes. They were read with `git diff` against HEAD
  (`4c62961e3`, 2026-12-16). The diff touches `machinery.ts`, `machinery-system.ts`,
  `machinery-logistics.ts` and `registry/machinery.ts`; `machine-capability.ts` and
  `lifecycle-drivers-environmental.ts` are unchanged from HEAD.
- The prompt's "Current implementation notes" were checked against the tree and are partly
  inaccurate: `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER` already existed in HEAD
  (`git show HEAD:src/farmbench/engine/machinery.ts`, lines 1569 and 164), and the actual new cold
  symbol in the working tree is `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status now publishes freezing basis, live cold-start risk and winter-diesel state; alerts lag state. |
| 2 | Freezing detection | [02-freezing-detection.md](02-freezing-detection.md) | `isFreezingSeason` is shared but four different freeze authorities disagree; the calendar band skips Dec 1–Jan 23. |
| 3 | Cold-start risk | [03-cold-start-risk.md](03-cold-start-risk.md) | Flat 0.25 uplift plus a hard binding refusal; tank/eligibility semantics, no temperature scaling. |
| 4 | Breakdown hazard | [04-breakdown-hazard.md](04-breakdown-hazard.md) | Cold risk does feed the real breakdown roll (headers included), but per phase and with no cause record. |
| 5 | Wear | [05-wear.md](05-wear.md) | `COLD_WEAR_MULTIPLIER` 4 against an unnamed 0.5 warm factor is 8×, and stacks with frozen-ground 1.6×. |
| 6 | Mitigation | [06-mitigation.md](06-mitigation.md) | Winter grade is reachable only at the elevator pump; no warm-up; full-tank grade switch deadlocks. |
| 7 | Profit | [07-profit.md](07-profit.md) | A cold-start lens exists, but its synchronous row is a 1-day proxy labelled 365 days and the real runner is test-only. |

See [findings-and-fixes.md](findings-and-fixes.md) for the disposition of every previous finding and
the severity-ranked open list.

## Evidence labels

- **source-verified** = read in this checkout (`src/`, registry, tool schemas, or `git diff` of the
  working tree).
- **committed-artifact** = committed doc/artifact (the `lat.md` graph or HEAD source).
- **runtime-probed** = executed here. **None** was run for this audit.
- **historical** = CHANGELOG / lat.md past-change statement.
