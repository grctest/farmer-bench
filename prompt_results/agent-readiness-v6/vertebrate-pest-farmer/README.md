# Audit index — The vertebrate-pest farmer (agent-readiness v6 re-run)

## Scope and persona

One narrow strategy is audited: a wildlife-damage manager whose edge is exclusion — scout deer, geese, crows, voles and rabbits, install matched netting/exclusion/repellent/rodent controls, watch efficacy decay, and re-scout/re-install before stage-weighted damage compounds. Insect/disease control, fertility, irrigation, marketing, livestock and the farmer's home/succession life are out of scope except where a wildlife decision changes them.

This is a **source-first, current-code audit**. All material claims below are derived from the current `src/farmbench` and the `lat.md/` design docs read in prompt section 1. No test command, full check chain, or live model provider was invoked. No fixed-seed public-dispatcher probe was run (the operator forbade tests and did not authorize a probe), so **runtime behavior was not re-probed**; no claim of runtime success is made.

## Evidence run parameters

| Parameter | Value used in this audit |
|---|---|
| Seed | None executed. `--seed 1` is the prompt's example only; no run/artifact was produced or consumed. |
| Ruleset | `standard` (default system set; `createStandardSystems`, `CANONICAL_SYSTEM_ORDER`) as current source defines it. |
| Opening scenario | Default `buildStartingState` opening (no wildlife seam at opening — `field.wildlife` is created only by the two public tool handlers). Source-derived. |
| Horizon | 365 days / 4 phases / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`). Source-derived arithmetic only. |
| Runtime probe | Skipped. No `bun test`, no dispatcher probe, no LLM. |

## Evidence-class legend

- **source-verified** — derived by reading current source or design docs in this session.
- **committed-artifact** — a checked-in dated artifact (none was used as proof of current behavior).
- **runtime-probed** — would require an executed fixed-seed dispatcher run (none performed).
- **historical** — a prior report used only as a lead (frontend report and prompt "current implementation notes").

## Overall verdict

**Partially functional.**

- **Technical support:** the wildlife seam is exposed once (three `field_work` tools), provider-visible, phase-gated, dispatched through the standard validation/normalization/idempotency path, and backed by live engine mutation, observation, Night complaint settlement, ledger posting and invariant checks. Two defects prevent "fully functional": a paid scouting call activates hidden damage the agent cannot see (M-62-1), and the payback gate/recommendations fall back to hidden seeded pressure when the sighting is stale (W-62-2).
- **Economic viability:** **Not verifiable** from a source-only audit, and source arithmetic does not establish persona profitability. The only default installation path requires a prior scouting call, and that call is what activates the damage the control is meant to suppress; no wildlife persona/counterfactual lane exists to show a protected field beating a never-scouted field. Generic reference profitability on seed 1/3 is not evidence for this persona.

## Stage index

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Scouting | [02-scouting.md](02-scouting.md) |
| 3. Controls | [03-controls.md](03-controls.md) |
| 4. Installation | [04-installation.md](04-installation.md) |
| 5. Efficacy | [05-efficacy.md](05-efficacy.md) |
| 6. Alerts and standing | [06-alerts-and-standing.md](06-alerts-and-standing.md) |
| 7. Profit | [07-profit.md](07-profit.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 2 | M-62-1, W-62-2 |
| Low | 2 | W-62-3, W-62-4 |

Top findings:
1. **M-62-1 (Medium)** — paid scouting activates seeded `wildlifePressure` damage with no control installed, and the hidden per-species pressure driving the loss is still not exposed (aggregate `fieldDamageFactor` is published, which only partly mitigates it).
2. **W-62-2 (Medium)** — with a seam active but a stale sighting, `get_wildlife_status` recommendations and `install_wildlife_control`'s default payback gate silently use hidden seeded pressure, so the agent sees null pressure yet can be refused `BELOW_ECONOMIC_THRESHOLD`.
3. **W-62-3 / W-62-4 (Low)** — `scout_wildlife` omits the standard owner-hour charge, and declared payback aliases are accepted by validation but silently ignored by the install handler.

## Prior audit lineage

No earlier report exists in this target folder. The prompt's "Current implementation notes (post-remediation)" are treated as **historical leads** only and were re-derived from current source; see the "Resolved since prior audit" section in [findings-and-fixes.md](findings-and-fixes.md). The frontend review at `frontend_reports/62-vertebrate-pest-farmer/report.md` is likewise a **historical** lead.
