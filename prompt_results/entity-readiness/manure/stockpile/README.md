# Manure stockpile (`stockpile`) entity audit

- Prompt: `prompts/plan-prompt/manure-03-manure-stockpile.md`.
- Evidence frame (recorded, **not executed**): fixed seed `1`, ruleset `standard`, default opening scenario, 365-day horizon / 1,460 ticks. No fixed-seed dispatcher probe was authorized, so no runtime behavior is claimed.
- Method: source-first static audit of current `lat.md/` design docs (non-test), root `README.md`/`CHANGELOG.md`, and current `src/`. Prior report text in this folder is treated as **historical** leads only.
- Claim labels: **source-verified** (current code/docs), **committed-artifact** (pre-existing file evidence), **historical** (prior audit), **runtime-probed** (none in this audit).

## Overall verdict

**Partially functional**

- **Technical support:** the stockpile identifier, priced registration, Night fill/mass-balance, overflow fine, haul/compost, gated land return, MMP cadence, observation and NAV are live and source-verified. Two Medium gaps keep it short of fully functional: stored stockpile mass cannot be spread directly through `apply_manure` once the herd pool is empty (M-01), and the published `manure_storage` waste duty is sampled/advertised but never charged on inspection (M-02).
- **Economic result:** **not established.** Source-only arithmetic prices the stockpile as the cheapest capacity (0.4¢/kg) with the smallest overflow fine (8,000¢), and proves the run-hash-order Night path exists, but no fixed-seed 365-day run was executed; neither technical support nor entity profitability is proven by a runtime path.

## Stage index

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and registration | [stage-01-identity-registration.md](stage-01-identity-registration.md) | Pass (Low caveats L-03, L-04) |
| 2 | Daily generation and storage dynamics | [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md) | Pass |
| 3 | Hauling, composting and land return | [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md) | Partial (M-01) |
| 4 | Compliance and deadlines | [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md) | Partial (M-02) |
| 5 | Application gates and setbacks | [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md) | Pass |
| 6 | Live path versus advisory | [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md) | Pass |
| 7 | Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Pass |
| 8 | Failure modes and recovery | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) | Partial (M-01, L-05) |
| 9 | Profit, invariants and repeatability | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) | Not verifiable (L-01) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium, 5 Low, 0 Critical, 0 High. A "Resolved since prior audit" subsection records prior F-02 as closed and prior F-01 as still open (now L-01).

## Verification

See [verification.md](verification.md) for inspected files, symbol map, evidence labels and explicit limits. No tests, full check chain, live provider, source/config/catalog/`lat.md/` edits, or dispatcher probe were performed.
