# 10 — Technology adoption and data operations

Priority: **low–medium**. The simulator has strong precision-ag tools; the adoption and data
management decisions around them are thin.

## Why this matters

FarmBench already offers a remarkable technology surface: sensors, subscriptions, imagery,
variable-rate irrigation and fertilization, variable-rate prescriptions, soil tests, strip
trials, automation assets, machine configuration, and a provider observability layer
(`lat.md/precision-agronomy.md`, `lat.md/information-programs.md`,
`lat.md/scheduler.md §Capital automation`, `lat.md/tool-plumbing.md §Machinery and operations
tools`).

What a real farm manager also does is decide **whether to adopt** a technology, **how to make it
work**, and **what to do with the data**:

- Does this sensor/subscription/robot pay for itself on my acreage?
- Will it be compatible with my current equipment and software?
- Who owns the data, and can I share it with an agronomist?
- What happens when the subscription lapses or the vendor disappears?
- Is rural connectivity good enough for a cloud-based tool?
- Do I need a drone license, and who flies it?
- Is the yield map trustworthy enough to base a prescription on?
- How long is the learning curve, and who trains the crew?

These are realistic, high-value planning tasks, and they are especially well suited to an AI
agent because they require reading specs, comparing options, and reasoning about uncertainty.

## Current coverage and where it stops

| Already implemented | Where | Missing around it |
|---|---|---|
| Sensors, subscriptions, noise reduction | `lat.md/information-programs.md §Sensors and subscriptions` | Adoption ROI, compatibility, data ownership, vendor risk |
| Imagery products and prescriptions | `lat.md/crops.md §Precision imagery and decision support` | Drone licensing, flight operations, image quality, cloud cover |
| Variable-rate irrigation/fertilizer | `lat.md/land-water.md §Farm utilities`, `lat.md/precision-agronomy.md §Variable rate` | Data pipeline: soil samples to zones to prescription to as-applied map |
| Automation assets and nightly effects | `lat.md/scheduler.md §Capital automation` | Adoption decision, integration, maintenance, labor displacement |
| Machine configuration and calibration | `lat.md/machinery-labor.md` | Telemetry, predictive maintenance, software updates |
| Observability and provider fidelity | `lat.md/providers.md §Fidelity and perturbation` | Farm data quality and decision-support tools as purchased services |
| Precision agronomy and strip trials | `lat.md/precision-agronomy.md §Strip trials` | Evidence-based adoption and trial design at the whole-farm level |

## Gap inventory

### A. Technology adoption decisions

- Capital cost, subscription cost, installation, training, and maintenance.
- Expected benefit by acreage, crop, and labor savings.
- Payback period and risk.
- Compatibility with existing machines, ISOBUS, and software.
- Vendor stability and support.
- Lease vs. buy vs. service contract.
- Pilot before scale: a strip trial or a single-field trial.
- A failed adoption and the cost of reversing it.
- The human side: who learns it, who maintains it, and who owns the decision.

### B. Data operations

- Yield maps, as-applied maps, soil sample points, scouting notes, and imagery.
- Data cleaning and outlier handling.
- Data ownership and sharing agreements.
- Backup and retention.
- Integration between farm management software, machine displays, and agronomist tools.
- Privacy: what can be shared with a buyer, a lender, or a neighbor.
- A data loss or corruption event.
- Using historical data to set a prescription.
- Deciding when data is too stale or too sparse to act on.

### C. Connectivity and hardware reliability

- Rural broadband and cellular coverage.
- RTK/GNSS signal and correction service.
- Cloud outages and offline operation.
- Sensor calibration drift and battery life.
- Device failure and replacement.
- Cybersecurity basics: account security, phishing, and data breach.
- A technology failure during a critical operation.

### D. Drone and robot operations

- Drone registration, remote pilot license, and flight rules.
- Battery life, flight time, and coverage per flight.
- Weather and wind limits.
- Image resolution and processing time.
- Spray drones and their label/coverage constraints.
- Ground robots: field traffic, charging, maintenance, and safety.
- Insurance and liability.
- A drone failure or a lost aircraft.

### E. Decision-support services

- Agronomist, nutritionist, and data-analytics subscriptions.
- Advice quality and bias; the existing advice model is a good base.
- A recommendation that conflicts with the farm's own data.
- A service that is not worth renewing.
- A vendor that sells data without permission.
- A model/AI tool that gives a confident but wrong recommendation. This is a nice meta-test for
  AI agents.

### F. Technology and labor

- Automation displaces a task but still needs labor for exceptions, maintenance, and supervision.
- A robotic milker still needs hands (`labourHoursStillRequiredPerDay` already encodes this).
- Training and change management.
- Worker resistance or skill gaps.
- A technology that increases labor rather than reducing it.

## Proposed implementation

### State seams

```text
TechnologyState                  // optional
  adopted: TechnologyAsset[]     // bounded: kind, vendor, cost, installDay, status
  subscriptions: TechSubscription[]
  trials: TechTrial[]            // bounded: technology, field, start, end, result
  data: FarmDataAsset[]          // bounded metadata, not bulk data
  failures: TechFailure[]        // bounded
```

```text
ConnectivityState                // optional, could be scenario-level
  broadbandQuality, cellularQuality, rtkQuality
  outages: ConnectivityOutage[]  // bounded
```

Keep bulk data out of `FarmState`. Store metadata and derived summaries; persist raw artifacts
elsewhere if the benchmark needs them.

### Tick and Night hooks

- A `technology` pass can apply subscription renewals, device failures, and data staleness.
- Night: device health, subscription billing, data backup, and a vendor-support ticket.
- New streams: `technology.failure`, `technology.connectivity`, `technology.data`.

### Tools

- `evaluate_technology` — a financial/operational comparison; returns payback, risk, and a
  confidence band. It should not reveal hidden yields.
- `adopt_technology` / `cancel_technology`.
- `start_technology_trial` / `get_trial_result`.
- `get_data_assets` / `share_data` / `revoke_data_share`.
- `backup_data` / `restore_data`.
- `flight_drone` / `schedule_drone_imagery` / `get_drone_status`.
- `file_data_breach` — a compliance/incident path.

### Integration points

- Sensors/subscriptions: `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`, and
  `advisedLagDays` are the effect surface. Adoption should change these, not bypass them.
- Imagery: `orderImagery` can require a drone license or a satellite subscription; the output
  noise and revisit already exist.
- Variable rate: `applyVariableRatePrescription` can require a data-quality threshold; a stale
  or sparse dataset should lower prescription quality.
- Automation: `AUTOMATION_ASSET_PROFILES` and `labourHoursStillRequiredPerDay` already encode
  the labor reality; adoption should reuse them.
- Machinery: telemetry can feed predictive maintenance, but must not eliminate breakdowns.
- Advice: a paid decision-support service can reduce noise or bias, but not reveal truth.

### Catalog

- `TECHNOLOGY_CATALOG`: kind, cost, capacity, compatibility, maintenance, confidence.
- `SUBSCRIPTION_TIERS`.
- `DRONE_RULES`: registration, license, flight limits.
- `DATA_SHARING_TERMS`: what can be shared and with whom.
- `CONNECTIVITY_PROFILES`: rural/urban, outage frequency.

### Observation and alerts

- A subscription renewal or expiry.
- A device offline or a battery low.
- A trial result ready.
- A data backup overdue.
- A data-sharing request from a buyer or agronomist.
- A drone flight window or license expiry.
- A recommendation that conflicts with the farm's data.

### Scoring and conduct

- Adoption is a capital and operating decision; the reward is improved efficiency or reduced
  loss, not a direct score bonus.
- A failed technology should cost money and time, with a real option to reverse.
- Conduct can report technology ROI, data stewardship, and automation labor impact.
- Exploit check: an agent should not be able to buy a sensor that reveals hidden truth, or
  claim a data-driven benefit without the data. Keep the information-fidelity boundary intact.

## Suggested first slice

1. One technology adoption decision with a trial option (e.g. a soil-moisture sensor network).
2. Data staleness affecting prescription quality.
3. A connectivity outage during a critical operation.
4. A drone license and one imagery flight.
5. A data-sharing request with a privacy choice.

This is enough to test adoption reasoning without building a full technology economy.

## Acceptance criteria

- Absent seams leave existing precision-ag and automation behavior unchanged.
- A trial can produce a noisy result and does not reveal hidden truth.
- Adoption changes cost and an operational factor, not a free score.
- Data staleness lowers a prescription or advice quality deterministically.
- A connectivity outage has a bounded effect and a recovery path.
- Invariants reject negative costs, unknown technologies, and shared data without a term.
- No exploit gives full information fidelity for free.

## References to reuse

- `lat.md/precision-agronomy.md` — sensors, imagery, variable rate, trials.
- `lat.md/information-programs.md` — subscriptions, advice, information dating.
- `lat.md/scheduler.md §Capital automation` — automation assets and labor.
- `lat.md/machinery-labor.md` — calibration, telemetry-adjacent maintenance.
- `lat.md/providers.md` — fidelity and observability boundary.
- `lat.md/agent-memory.md` — bounded data/metadata storage pattern.
