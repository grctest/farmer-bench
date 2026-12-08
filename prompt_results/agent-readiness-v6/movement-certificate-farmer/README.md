# Movement-certificate farmer audit

Persona: a compliant mover whose edge is paperwork that moves - logging every herd movement, issuing certificates that unblock sales, and never tripping a standstill over a 365-day season.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical result:** movement logging, certificate issuance, bounded history and the all-outlet sale gate are wired in source. The one confirmed gap is that no public verification action samples `herd.movements` against chain-audit evidence (MV-02). The enhancement pass adds a cap-boundary defect that can strand a herd (NEW-01, High) and a cash-capped evasion fine (NEW-02, Medium).
- **Economic result:** **not established.** Fixed setup seed 42, `realism_v1`, "standard diversified farm", 365 days - **not re-probed**.

### Enhancement pass

| Disposition | Count |
|---|---|
| Confirmed | 2 (MV-02, MV-04) |
| Corrected | 0 |
| Invalidated | 0 |
| New | 2 (NEW-01 High, NEW-02 Medium) |

Both resolved carryovers (MV-01, MV-03) were re-confirmed resolved at their current symbols.

## Evidence setup

| Field | Value |
|---|---|
| Seed | 42 (fixed; not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Detail | `individual` |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 | [stage-2-logging-certificates.md](stage-2-logging-certificates.md) | Functional (source) |
| 3 | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) | Functional (source) |
| 4 | [stage-4-standstill-quarantine.md](stage-4-standstill-quarantine.md) | Functional (source) |
| 5 | [stage-5-verification.md](stage-5-verification.md) | Partial - MV-02 |
| 6 | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) | Functional (source) |
| 7 | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not established |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 / High 1 / Medium 2 / Low 1.

## Scope

Agentic farming operations only. Disease response, breeding, feeding and price strategy are out of scope except where a movement decision changes them.
