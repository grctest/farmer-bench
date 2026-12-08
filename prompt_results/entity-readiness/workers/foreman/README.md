# Foreman (role `foreman`) — entity readiness audit

- **Entity:** one hired foreman worker, role string `foreman`, span `FOREMAN_SPAN_OF_CONTROL = 5`.
- **Evidence setup:** seed 42, current ruleset, opening scenario `standard`, horizon 365 days.
- **Overall verdict:** Partially functional -> Partially functional (unchanged by the enhancement pass).
- **Technical support:** hire and promotion both produce a real `foreman` `WorkerState`;
  span-of-control, the chore allowlist, the spray/harvest blocklist, `set_autonomy_policy` and the
  fail-closed Night review are implemented and reachable. The main gaps are caller-controlled
  authority (`managerId` defaults to the owner) and a farm-wide coupling in `taskReviewScore`.
- **Economic result:** the foreman is paid from the `machinery` wage band (role key ≠ band key),
  settles once, and is subject to morale/resignation. Foreman profitability is not inferred from
  one seed; the economic value of delegated review throughput is structurally present but not
  measured here.

**Enhancement pass:** the five findings FOR-01..FOR-05 were re-derived from current source and all
still reproduce; two new Medium authority findings were added (NEW-01: Night auto-verification
ignores a foreman's availability/employment; NEW-02: haul-order review is not scoped to the
operator's manager). Counts: 5 confirmed / 0 corrected / 0 invalidated / 2 new. Runtime not
re-probed.

## Files

| File | Covers |
|---|---|
| `stage-01-04-identity-assignment-skills-scheduling.md` | stages 1–4 |
| `stage-05-08-authority-payroll-safety-performance.md` | stages 5–8 |
| `stage-09-12-duties-failure-observation-economics.md` | stages 9–12 |
| `findings-and-fixes.md` | ranked findings FOR-01.. |
| `verification.md` | verified / not verified, rg patterns, evidence classes |

## Verdict summary

| Aspect | Result |
|---|---|
| Hire/promote to `foreman` | Pass (source-verified) |
| Span of control = 5, enforced | Pass (`SPAN_EXCEEDED`) |
| Chore allowlist enforced | Pass, but caller-controlled (`managerId` default owner) (FOR-02) |
| Spray/harvest blocklist | Pass in scheduler + `delegate_work_order` |
| Autonomy policy grant | Pass (`FOREMAN_NOT_AUTHORISED` without it) |
| Critical work fails closed | Partial: Night ignores foreman availability (NEW-01) |
| Review score coupling | Partial (farm-wide delegation quality) (FOR-01) |
| Review authority scope | Partial: haul reviews unscoped (NEW-02) |
| Wage band key mismatch | `foreman` → `machinery` (FOR-04) |
| Night helpers exported | No (`rollInjury` private) (FOR-05) |
| Runtime 365-day run | **Not re-probed** |
