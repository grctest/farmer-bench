# Nitrogen-MRTN steward farmer — audit index

Seed/ruleset/horizon: not re-probed / single baseline / 365d. Evidence: source-verified / committed-artifact / historical. Runtime NOT re-probed.

## Overall verdict: Partially functional
- Technical: Partially functional — soil/orientation reads, soil_test, fertilise/lime application with inventory reservation and completion conversion, beta uptake and capped harvest export are live; MRTN tool≠builder credited rate, fall-N gate is caller-opt-in, wet-spring/nitrate-decay wiring narrow.
- Economic: Not established — no persona run probed; committed reference seeds 1–3 unprofitable (README) is scripted-driver artifact, not persona proof.

Stages: [01-orientation](01-orientation.md) Partially · [02-guidance](02-guidance.md) Partially (High parity) · [03-application](03-application.md) Partially · [04-timing](04-timing.md) Partially (High fall gate) · [05-uptake-and-export](05-uptake-and-export.md) Fully (source) · [06-manure-overlap](06-manure-overlap.md) Partially · [07-profit](07-profit.md) Not verifiable (econ)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Prior: prompt notes "all four MRTN findings remain open; V29-04 High MRTN unreachable + cannot surface builder rate". Re-derived: reachability now fixed (schema), parity still broken — see findings. Design docs: crops, crop-operations, nutrient-herd-detail, precision-agronomy, environmental-systems (headings/manure sections), weather, scheduler, tool-catalog/plumbing/domains + README/CHANGELOG.
