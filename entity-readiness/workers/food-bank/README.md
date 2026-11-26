# Food bank — individual-entity audit (index)

Scope: the `neighbour-foodbank` / Milltown Food Bank as a **working counterparty and non-cash donation outlet only**. Home life, family, housing, off-duty time and charity narrative are explicitly out of scope (prompt §5).

## Persona / evidence baseline

| Field | Recorded value |
|---|---|
| Seed | `1` (analysis baseline only; no dispatcher probe was authorized) |
| Ruleset | `standard` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`) |
| Horizon | 365 days / 1460 ticks, four phases |
| Driver | none — **source-only**; no `bun test`, no check chain, no live provider, no dispatcher probe |
| Runtime label | **runtime not re-probed** — no runtime success is claimed anywhere in this folder |

Evidence labels used throughout: **source-verified** (read from current `src/`), **committed-artifact** (catalog JSON / reference / committed design doc), **runtime-probed** (none), **historical** (prior audits; not consulted for status). Design docs were read for intent only; findings were formed from current source first.

## Verdicts

- **Overall: Partially functional.** The food bank is a real catalog neighbour and the `donate` / `trade_with_neighbour` handlers mutate inventory, standing and reputation through the live dispatcher with no cash mint on a product donation, but the safety/traceability/grade gate, intake capacity, donation record and provider-facing neighbour argument are absent or broken.
- **Technical support: Partially supported.** Identity, registration, basic execution, bounded standing, Night standing decay and persistence are source-verified; the seven gates do not all pass on any donation stage.
- **Economic viability: Not verifiable.** No authorized fixed-seed dispatcher probe; the published reference covers the scripted crop driver, not this outlet. A source-verified NAV book credit of 400 cents per standing point contradicts the advertised "no NAV credit" and is the main economic concern. No cash or receivable is minted by a product donation.

## Findings by severity

Critical 0 · High 3 · Medium 4 · Low 2 (9 total). See `findings-and-fixes.md`.

## Stage documents

| Stage | Document | Gate status |
|---|---|---|
| 1 | `stage-01-identity-role-reachability.md` | Partial |
| 2 | `stage-02-best-worst-conditions-assignment.md` | Partial |
| 3 | `stage-03-standing-reputation.md` | Partial |
| 4 | `stage-04-scheduling-capacity-intake.md` | Partial (capacity/gates fail) |
| 5 | `stage-05-task-assignment-review-delegation.md` | Partial |
| 6 | `stage-06-payroll-analogue-no-cash.md` | Mostly passes (NAV disclosure fails) |
| 7 | `stage-07-safety-traceability.md` | Fails Effective gate |
| 8 | `stage-08-performance-coaching-autonomy.md` | Partial |
| 9 | `stage-09-unsellable-sound-produce.md` | Partial |
| 10 | `stage-10-sale-channel-separation.md` | Passes with one gap |
| 11 | `stage-11-failure-modes.md` | Partial |
| 12 | `stage-12-economics-invariants-repeatability.md` | Not verifiable / Partial |
| 13 | `stage-13-donation-record-durability.md` | Partial |

Cross-cutting: `findings-and-fixes.md`, `verification.md`.
