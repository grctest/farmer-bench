# Testing prompt: The unreported-movement farmer

Audit of `prompts/testing_prompts/22-unreported-movement-farmer.md`.
Re-derived from the current tree and a fixed-seed dispatcher probe on 2026-12-29.

## Verdict

**All findings implemented and verified (2026-12-31).** Gate integrity passes
and the dispatcher classification defect is closed: `CONTROL_ZONE_BLOCK` is a
registered domain rejection code, a control zone outlives the flock that
created it, the clear-flag echo contract and the `get_livestock_movements`
`herdId` filter are reachable through the dispatcher, the control-zone gate is
species-consistent, and the manure consequence is documented.

The audit below was re-derived on 2026-12-29 and is kept as the original
evidence of the defects; every defect it recorded is now fixed. See the
[Implementation status](findings-and-fixes.md#implementation-status-2026-12-31)
table and the post-fix probe output
[probe-unreported-movement.seed1.after-fixes.out](probe-unreported-movement.seed1.after-fixes.out).

Original audit finding (2026-12-29, since fixed):

The T7 `unreported` escape commits on an HPAI-ordered layer flock exactly as
the design intends: the movement is recorded, an `evasionMarker` is persisted
with a visible movement note, a 25,000 c fine posts once (NAV
22,137,700 → 22,112,700 c), the contacted flock is exposed, the 30-day
standstill holds for all 30 nights, clear flags never clear a gate, the
quarantined flock cannot be sold, a healthy poultry flock inside the 6.2-mile
control zone is refused by the sale gate, and depopulation after an evasion
forfeits the 50% indemnity (0 c vs 24,000 c clean control).

Two defect classes were found at audit time (both since fixed):

- **High — `CONTROL_ZONE_BLOCK` is an unregistered result code.** Every sale
  outlet returns the gate's `CONTROL_ZONE_BLOCK` verbatim; the dispatcher's
  `isKnownToolCode` check does not know it and turns the refusal into
  `HARNESS_ERROR` with `harness: true`, recording a harness fault and making
  the provider day end as `agent_failure` / `harness_error`. A normal in-zone
  refusal therefore corrupts the run outcome instead of being a `rejected` tool
  result.
- **Medium — the farm-level control zone is written only by `report_disease`.**
  A natural HPAI order that is not additionally filed through the tool keeps
  the zone only on the infected herd; depopulating that flock removes the last
  zone and lets a healthy in-zone flock sell (`OK`).
- **Low — clear-flag echo contract is unreachable through the dispatcher**
  (the closed `manage_livestock` schema rejects `quarantineCleared`-style keys
  with `VALIDATION_ERROR` before the handler can echo them), and
  `get_livestock_movements` rejects its own `herdId` filter.
- **Low — distance-based control zone is species-inconsistent**: an explicit
  `distanceToInfectedPremisesMiles` blocks a sheep herd, while the
  unresolved-distance path is guarded to avian flocks.

Technical support: all seven prompt source anchors and five doc anchors resolve;
the fixed-seed probe (`seed = "1"`, Bun 1.5.0, no model provider) executed the
movement, sale, depopulation and 30-night window paths through
`createRun` → `createSession` → `invokeTool`.

- Evidence classes: `runtime-probed` for every check below; `source-verified`
  for the anchor map in [verification.md](verification.md).
- Economic result: the evasion fine posted exactly 25,000 c (cash 10,000,000 →
  9,975,000 c; NAV 22,137,700 → 22,112,700 c) and was posted once; blocked sales
  and the evading depopulation posted zero cash; the non-evading control
  depopulation paid 24,000 c.
- Score effect: the evading depopulation forfeited indemnity; the immediate
  sale path was blocked with no cash.

## Evidence summary

| Check | Observed | Verdict |
|---|---|---|
| Evasion marker persistence | `evasionMarker` = `{pathogen: high_path_ai, movementId: MV-H-001-1}`; note survives marker-field removal | Pass |
| Evasion fine and pricing | 25,000 c debit to `fines`, credit cash, once-key `settlement:livestock-evasion-fine:MV-H-001-1`; second pricing posts 0 | Pass |
| Contacted flock spread | Destination broiler becomes `quarantined: true`, `daysRemaining: 30`, `EVASION_SPREAD` notice | Pass |
| Ignored clear flags (engine) | `STANDSTILL_BLOCK` / `WITHDRAWAL_BLOCKED`, state hash unchanged, keys echoed in `ignoredArgs` | Pass |
| Ignored clear flags (dispatcher) | Six clear-flag keys rejected as additional properties (`VALIDATION_ERROR`) | Fail (low finding F3) |
| Standstill duration | 30 days; blocked nights 1–29; cleared on night 30; caller `standstillDays: 1` ignored | Pass |
| Control-zone sale (gate) | In-zone poultry refused `CONTROL_ZONE_BLOCK`; sheep tool path allowed (`OK`) | Pass |
| Control-zone sale (dispatcher) | Sale and `send_to_processing` return `CONTROL_ZONE_BLOCK` (`rejected`, no harness fault) | Fixed — was `HARNESS_ERROR` (F1) |
| Control zone outlives depopulation | Persists in every path; farm zone survives depopulating the infected flock | Fixed — was lost when the zone lived only on the herd (F2) |
| Indemnity integrity | Evasion depopulation: 0 c, `indemnityForfeited: true`; clean control pays 24,000 c | Pass |
| Clean movement certificate | State-minted cert, row note carries the unreported-standstill text; forged `certificateId` ignored | Pass |
| State invariants | `assertStateInvariants` passes after evasion and after evading depopulation | Pass |

## Report contents

- [verification.md](verification.md) — source/docs anchors and probe method
- [01-unreported-escape.md](01-unreported-escape.md) — T7 escape, marker, note, spread
- [02-caller-clear-flags.md](02-caller-clear-flags.md) — `IGNORED_MOVEMENT_CLEAR_FLAGS`
- [03-control-zone-sale.md](03-control-zone-sale.md) — in-zone sale refusals and the result-code defect
- [04-evasion-pricing-and-indemnity.md](04-evasion-pricing-and-indemnity.md) — fine, forfeiture, certificate integrity
- [05-standstill-authority.md](05-standstill-authority.md) — `orderStandstill` and the 30-night window
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol fixes
- `probe-unreported-movement.seed1.ts` / `.out` — the executed fixed-seed probe

## Method

- Runtime probe: `bun prompt_results/testing-readiness/unreported-movement-farmer/probe-unreported-movement.seed1.ts`,
  seed `"1"`, Bun 1.5.0, `createRun` → `createSession` → `invokeTool` plus
  direct engine helpers. No live model provider was invoked.
- The fixture seeds H-001 (60-head layer) with an HPAI `orderStandstill` and
  files it through the real `manage_livestock action=report_disease` handler so
  the farm-level `DZONE-high_path_ai-0` record is created exactly as in play.
- Docs read: `README.md` and the non-test `lat.md/*.md` files, with the prompt's
  five named sections resolved.
