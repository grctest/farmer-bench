# Weather spray-stop breaches — agent-readiness audit (re-audit)

Prompt 53. Lens: rain and wind spray stops, obeying stop-spray rules mid-job and understanding
breach pricing and drift physics. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider). Spray compliance is the whole edge;
marketing, livestock, energy and the farmer's home life are out of scope.

**Verdict: READY-WITH-GAPS.** The stop comparison, breach settlement (violation + drift
complaint + 3,000-cent rebook debit) and the geometric drift-complaint path are live. The
mechanic is still optional twice over (the stop rule itself and the strict pause), post-spray
rainfast wash-off is unwired, the penalty is flat, and the new `get_spray_stop_status` preview
exposes exact future weather (High) while its provider schema cannot carry the arguments it
advertises.

This re-audit is **static**: `lat.md` docs, `README.md` and `src/` were read and searched with
grep/glob. **No runtime probe was run** (no tests, no check chain, no 365-day simulation).

Counts against the previous report: **0 resolved, 1 partially resolved, 5 still present,
12 new** (1 High, 8 Medium, 3 Low).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Stop preview exists as a separate tool; booking quotes no margin and the tool's schema omits its own arguments. |
| 2 | Stop rules | [02-stop-rules.md](02-stop-rules.md) | Cutoffs are compared against seeded weather, but day-level and regime/microclimate-blind. |
| 3 | Breach pricing | [03-breach-pricing.md](03-breach-pricing.md) | 3,000-cent rebook debit is real; penalty flat and the same event yields two fines. |
| 4 | Drift term | [04-drift-term.md](04-drift-term.md) | Deposition geometry drives complaints and efficacy; the stop decision ignores it. |
| 5 | Job wiring | [05-job-wiring.md](05-job-wiring.md) | Strict pause is real at dispatch/activation/tick but opt-in. |
| 6 | Rainfast | [06-rainfast.md](06-rainfast.md) | Pre-spray gate only; washoff helper is dead code and dry-hours is a 0/48 proxy. |
| 7 | Profit | [07-profit.md](07-profit.md) | Persona lens is a yield patch, not a stop-vs-continue test; no run was executed. |

See [findings-and-fixes.md](findings-and-fixes.md) for the F1–F6 dispositions and the severity-ranked
N1–N12 findings with exact file/symbol fixes.

## Prompt inventory check (post-remediation notes)

- `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` — **confirmed** (`:40-66`);
  one tolerance authority? **No**: the default is 0.35 (`:29`) while
  `community.ts#SPRAY_DRIFT_RISK_TOLERANCE` is 0.25 (`:1033`).
- `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry` —
  **exists but unwired**: no production caller.
- `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet` — **confirmed** and
  used by `plant_field` (`src/farmbench/tools/registry/field-work.ts:344`).
- `src/farmbench/engine/community.ts#waterSetbackGate` — **confirmed** (`:913-951`), used only by
  `get_drift_risk`; its 30 m violation is not enforced by the spray gate.
- Changed files: `application-constraints.ts`, `work-windows.ts`, `crop-operations.ts`,
  `src/farmbench/tools/registry/observability.ts` — all read; the new observability entry is
  `get_spray_stop_status` (`:2815-2898`).
- "Resolved since the matching audit: the stopRule/breach preview gap is resolved" —
  **partially resolved**: the preview tool exists, but its provider schema omits `stopRule`
  and `completionDay`, it leaks future truth, and booking still quotes nothing.
  Real cutoff comparison, complaint and cash penalty remain live.
- Remaining caveat "[Medium] automatic stop-rule pause is opt-in (strict ticket policy) only,
  no post-spray washoff is wired and the breach penalty is flat" — **confirmed** (F1, F2, F3).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted run was indispensable and the operator
asked for a static audit); **historical** = CHANGELOG/lat.md past change.
