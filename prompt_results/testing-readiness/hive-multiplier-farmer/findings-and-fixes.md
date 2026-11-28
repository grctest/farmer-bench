# Findings and fixes — hive-multiplier farmer

Severity-ranked from **current** source plus provider-free helper probes (re-audit 2026-11-28). Every fix is prose only. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| HY-1 | **Medium** | open (re-confirmed) | source-verified + runtime-probed constant | `SPLIT_RECOVERY_DAYS` (25) is only a season-end cutoff; no persisted per-colony cooldown, so a requeened colony can be re-split within days |
| HY-2 | **Low / doc** | open (re-confirmed) | source-verified | `deriveSplitReady` is documented as feeding observations but has zero callers; `splitGate` is the actual authority |
| HY-3 | **Design** | open (re-confirmed) | source-verified | `deriveSplitReady` omits the health and season-recovery blockers present in `splitGate`, so a future rewiring could advertise a split the handler refuses |

No Critical/High findings: identity conservation, duplicate-id rejection, health gating and pollination truth all hold.

**Now-resolved / corrected items:** none. Repository-wide checks in this pass re-confirmed both the zero-caller status of `deriveSplitReady` and the absence of any `lastSplitTick` field; the probed constants match the prior values.

---

## Medium

### HY-1 — Recovery window is a calendar cutoff, not a split cooldown (source-verified + runtime-probed)

**Where:** `src/farmbench/engine/apiary-gates.ts:15,106-112`; mutation at `tools/livestock/registry-livestock-bees-actions.ts:996-1063`.

**Observed:** the probed `SPLIT_RECOVERY_DAYS = 25` is used only to reject splits after `day > 365 − 25`. No `lastSplitTick`/`splitReadyAfterTick` field exists in `ApiaryState` (re-checked repository-wide). Both parent and daughter become `queenless` after a split, which blocks an *immediate* second split indirectly, but a successful requeen can restore `queenright` long before 25 days. `max_colonies` and the priced `colony-split` lot bound the tactic, hence Medium.

**Fix:** (1) persist `lastSplitTick` on `ApiaryState`, stamped as `clock.ticks + SPLIT_RECOVERY_DAYS × 4`; (2) add a `splitGate` blocker while `ticks < lastSplitTick`, with catalog `requeening_recovery_days` as override; (3) validate the stamp in `assertApiary`/`assertStateInvariants` and add a requeen-at-day-5 regression.

## Low / Design

### HY-2 — Dead documented helper (source-verified)
`bees.ts:252-260` defines `deriveSplitReady`; current search finds no callers. `lat.md/livestock.md#Apiary` still claims it reaches observation; the live surface uses `splitGate` (`observe-views.ts`). Fix: delete the helper and correct the doc, or rewire it as a secondary view.

### HY-3 — Weaker readiness predicate (source-verified)
`deriveSplitReady` checks queenright/population/withdrawal/syrup but not `healthPct >= 50` or the season recovery window, both enforced by `splitGate`. Fix: if retained, delegate to `splitGate` so there is one readiness authority.

## Verified as guarded

- **Split health gate:** `apiary-gates.ts:80-114` + live handler `registry-livestock-bees-actions.ts:913-927`; constant `SPLIT_MIN_HEALTH_PCT = 50` probed.
- **High-water mark:** `apiary-gates.ts:41-66`; invariant `invariants-livestock.ts:407-419` and duplicate-id sweep `invariants.ts:1103-1105`.
- **No phantom colonies:** both establish and split use `allocateColonyId`; value transferred, not minted.
- **Pollination truth:** `bees.ts:574-599,667`; `POLLINATION_BOOKING_FEE_SHARE = 0.25` runtime-probed and invariant-checked.

## Suggested verification after any future fix

Seed-1 tool probe: split a healthy colony, requeen the daughter at day+5, attempt another split and assert a recovery blocker; winter-loss probe asserting the new id exceeds the persisted mark; dead-export audit asserting `deriveSplitReady` has a caller if its doc claim is retained.
