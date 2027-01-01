# Prompt: The conservation-lease farmer

Audit of `prompts/scenario-prompts/78-conservation-lease-farmer.md`, re-derived from
current source on 2026-12-29. Scope is the annual non-crop land-enterprise tech
tree (conservation easements and hunting leases) under the public tool surface
over a full 365-day season.

## Verdict

**Implemented and verified** (v6 remediation pass, 2026-12-30). All findings
CF-01..CF-09 are fixed at their root cause in `src/` and covered by focused
regression tests in `tests/unit/engine/v6-conservation-lease-fixes.test.ts`.
The original source-only audit verdict is preserved below as historical
evidence.

### Original audit verdict (pre-remediation, 2026-12-29)

**Partially functional** (source-verified, no runtime probe).

- **Technical support**: exposed, reachable, executed, persisted and settled
  end-to-end for the two published enterprises. One high-severity cropping-gate
  hole (partial-acre enrollments leave the whole field fully croppable) and one
  economic exploit (flat 20% clawback makes enroll-then-terminate pay 80% of the
  annual rent for a one-day commitment) remain. Duties, Night breach detection,
  expiry and NAV settlement are wired. See `findings-and-fixes.md`.
- **Economic result**: not established by a 365-day run (no fixed-seed dispatcher
  probe was authorized). Source-derived arithmetic shows the published payments
  are far below calibrated crop returns: `6,500 c/ac/yr` easement and
  `2,500 c/ac/yr` hunting lease versus `24,500–33,000 c/ac/yr` Story County cash
  rent and `12,000–18,000 c/ac/yr` FINBIN top-20% net farm income. A pure
  conservation-lease operation is economically thin on the standard calibration;
  the dominant strategy is the early-exit double-dip, not the honest annual lease.

### Re-audit guard status (from the prompt's implementation notes)

| Prior item | Result in current source | Evidence |
|---|---|---|
| Critical: enroll → terminate → re-enroll in the same year to mint cash each cycle | **Resolved.** `enrollLandEnterprise` now refuses a field with a `cycles` row for the current `yearIndex`, and `terminateLandEnterprise` writes that row. | source-verified (`land-enterprises.ts:249-260`, `426-433`) |
| High: partial-acre enrolled acres remain croppable | **Still open.** Confirmed at the current owner. | source-verified (CF-01) |
| Low (F1): `landEnterpriseNavBucket` excluded from total while docs claim folded in at par | **Stale / not open.** `lat.md/scoring.md` now states the annual payment is realised in cash and the memo bucket is excluded; `assembleNav` matches it. | source-verified (`scoring.ts:1054`, `1071-1092`, `lat.md/scoring.md:41`) |

## Persona parameters recorded

- Seed: none (no probe executed; proposed fixed seed for a later authorized run:
  `conservation-lease-v6`).
- Ruleset: `standard` / realism systems (`dispatcher.ts` builds
  `catalogSystemOptions(..., 'realism_v1', ...)`), difficulty `standard`.
- Opening scenario: canonical `standard` (`CANONICAL_OPENING_ID`), one 40-acre
  leased field `F-001`, opening cash `10,000,000 c`.
- Horizon: 365 crop-year days (year 0), four-phase clock (`M/A/E/N`).
- Runtime probe: **not performed** (no explicit operator authorization).

## Evidence classes

- `source-verified` — read from the current tree in this pass; all stage tables use it.
- `committed-artifact` — not relied on for persona claims.
- `runtime-probed` — none.
- `historical` — prior report contents were replaced; prior notes are used only as leads.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-enrollment.md](02-enrollment.md)
- [03-cropping-stop.md](03-cropping-stop.md)
- [04-notices-and-duties.md](04-notices-and-duties.md)
- [05-termination-and-expiry.md](05-termination-and-expiry.md)
- [06-opportunity-cost.md](06-opportunity-cost.md)
- [07-profit-and-repeatability.md](07-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read every non-test `lat.md` document directly under `lat.md/` (not
  `lat.md/tests/**` or `lat.md/.cache/**`), plus root `README.md` and
  `CHANGELOG.md`; `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and
  `lat.md/tools.md` were used as the implementation map.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` →
  `invokeTool` → handler → engine → Night (`events`) → observation → ledger/NAV
  → invariants.
- Confirmed `exportToolSchemas()` output for the four tools by static registry
  introspection (not a simulation/dispatcher run).
- Did not run `bun test`, the full check chain, or a live model provider.
