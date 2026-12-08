# Soil-erosion runoff farmer — agentic readiness audit

Lens: *rainfall and ground cover drive soil erosion and phosphorus/potassium runoff as a real environmental externality*, played through the public tool surface over one 365-day season.

Grounding docs: [[crops#Soil]], [[land-water#Drainage]], [[community-welfare]], [[environmental-systems]], [[tool-domains]], [[tool-catalog]].

## Verdict

**Partially ready -> Partially ready.** Erosion and P/K runoff are computed from real slope, cover, residue and rain, debited from soil pools at night, and can become a neighbour runoff complaint. The cover-management lever (`set_tillage_system`) and the `get_erosion_status` read are reachable. But the persona's profit lens is again a soil-fertility proxy, and several read/settle surfaces disagree about what erosion actually is.

Enhancement pass: all six findings re-verified against current source; F-4's scope was extended to the second read (`get_drainage_risk`), F-1/F-2/F-3/F-5/F-6 confirmed, and two new Low findings were added (residue double count; wrong enabling tool). No runtime probe was run.

## Findings by severity

| Severity | Count |
|---|---|
| High | 1 |
| Medium | 3 |
| Low | 4 |

Dispositions: confirmed 5, corrected 1, invalidated 0, new 2.

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [01-orientation.md](01-orientation.md) — soil cover, slope, drainage exposure.
2. [02-tillage-residue.md](02-tillage-residue.md) — tillage policy and residue cover.
3. [03-rain-erosion-runoff.md](03-rain-erosion-runoff.md) — rain removes soil and P/K.
4. [04-neighbour-complaint.md](04-neighbour-complaint.md) — the externality as a complaint.
5. [05-fertility-yield-debit.md](05-fertility-yield-debit.md) — topsoil/nutrient loss into pools and yield.
6. [06-profit.md](06-profit.md) — is erosion costly in a fixed-seed year.

Verification: [verification.md](verification.md).
