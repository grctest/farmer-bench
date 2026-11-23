# Stage 6 — Certification gates

The agent expects a missing certification to block the channel through the dispatcher, with the enabling tool cited, and expects to earn the gate in one season. **The block is real and the gate is reachable, but the rejection is incomplete.** `food_hub` declares `requires_certification: local_csa`, `sell_direct` refuses the sale with a domain `CERTIFICATION_REQUIRED`, and `local_csa` is a zero-transition certification that becomes `certified` immediately on application. The rejection data names the required certification but omits `enablingTool: 'apply_certification'`.

## What works

- The gate is data-driven and checked on the live path. `sell_direct` loads active certifications from `context.catalog.certifications.certifications` and, when `channel.requires_certification !== undefined`, requires a matching active definition (`:271-284`). Food hub's gate is `local_csa` (`src/farmbench/catalog/data/markets/markets.json:96`). `activeCertifications` (`src/farmbench/engine/certifications.ts:136-159`) only returns applications whose `certificationStatus` is `certified`. [[lat.md/compliance-trade#Certifications]]
- The refusal is a real dispatcher rejection: code `CERTIFICATION_REQUIRED` (`:287`) with `{channel, required}` (`:288-292`); `CERTIFICATION_REQUIRED` is in `DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts:422-428`), so it maps to `rejected`, not a silent no-op. [[lat.md/tool-domains#Result codes]]
- The gate is earnable in one season. `local_csa` has `transition_years: 0` (`certifications.json:57-67`), so `createCertificationApplication` stores status `certified` at once (`certifications.ts:342-352`) and `certificationStatus` keeps it certified (`:62-87`). The agent applies via `apply_certification` (`src/farmbench/tools/registry/certification.ts:41,97-102`), paying a per-acre fee (`:103-125`). A product gate on this channel is therefore reachable, unlike a three-year organic transition. [[lat.md/validity-evidence#Baselines]]
- A separate certification premium stacks on the sale through `resolveCertificationSale` (`:509-516`) and `certificationPremiumPct` (`certifications.ts:165-181`), gated by `certificationRecordsComplete` (`:202`). [[lat.md/marketing-channels#Direct channels]]

## What is broken or missing for an AI agent

- **The rejection does not cite the enabling tool.** Data is `{channel, required}` (`:288-292`); unlike other advisory/rejection paths that include `enablingTool` (e.g. `bin-entry.ts:82`, `diversified-enterprises.ts:277`), the agent is told *what* certification is missing but not *which tool* grants it (`apply_certification`). An agent without source access cannot recover the next action from the rejection. [[lat.md/agent-readiness]]
- No pre-sale gate status in orientation: nothing in `buildObservation` or `get_market_standing` reports which channels are currently gated for the farm (see [stage 1](stage-1-orientation.md)), so the agent can only discover the gate by triggering the rejection.
- Scope guardrail: general certification upkeep/records are out of scope here; only the gate's effect on the direct sale is audited. `certificationRecordsComplete` affects the separate certification premium (`:509-538`), not the channel gate.
- Probe note: no seeded run was available to observe a `CERTIFICATION_REQUIRED` rejection at dispatch time.

## How to fix

- Add `enablingTool: 'apply_certification'` plus the certification id and a short hint to the `CERTIFICATION_REQUIRED` data at `:288-292`, matching the enabling-tool convention used elsewhere.
- Include `gateSatisfied` / `requiresCertification` per channel in `get_market_channels` and `get_market_standing` so the agent can plan the application before attempting a sale.
- Add a seeded test: `sell_direct` to `food_hub` before `apply_certification` returns `rejected` with `enablingTool`, then succeeds after certification with standing/premium intact.

## Evidence

Source-verified: `market-channels.ts:271-294,509-516`; `markets.json:76-101` (gate at `:96`); `certifications.ts:62-87,136-181,202,327-363`; `certifications.json:57-67`; `tools/registry/certification.ts:41,97-125`; `tool-codes.ts:422-428`; `bin-entry.ts:82`. Runtime probe unavailable, see folder README.
