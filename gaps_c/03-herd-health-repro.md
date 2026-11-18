# 03 — Herd health calendar, reproduction detail, and biosecurity

Scheduled preventive medicine, breeding-season execution, and farm-gate biosecurity the farmer runs or delegates to vets/techs/workers.

## What's covered today

- Vaccination/treatment/withdrawal, quarantine, reportables/standstill/depopulation — [[livestock-systems#Disease and health]], [[livestock-systems#Movement, processing, and reportables]].
- Breeding windows, gestation, inbreeding/selection, sync protocols, embryo transfer — [[livestock-systems#Genetics and breeding]], [[livestock-systems#Advanced reproduction]].
- Preventive programme tasks (preg checks, FEC, lameness, SCC tests) with skill gates — [[livestock-systems#Preventive herd health]].
- Routine procedures (dehorn/castrate/tag/hoof/dental), vet/birth assistance, neonatal colostrum window — [[livestock-systems#Routine procedures]], [[livestock-systems#Nutrition and growth]].
- Movements log, certificates, processor slots; welfare/transport — [[livestock-systems#Movement, processing, and reportables]], [[livestock-systems#Welfare and husbandry]].
- Care ledgers, neglect flag — [[community-welfare#Animal care]].

## Missing farmer/worker tasks

1. **Vet/tech calendar.** Annual herd-health visit, pregnancy-diagnosis day, breeding-soundness exams, dehorning/vaccination days — booked weeks ahead, with yard/muster labor supplied by farm crew. No `book_vet_visit` equivalent of contractor booking exists.
2. **Heat detection system.** Tail paint/patches, activity monitors, twice-daily observation stands; AI technician booking vs natural service sire management. Conception uses [[livestock-systems#Advanced reproduction]] streams but not detection effort.
3. **Semen/embryo cold chain.** Tank nitrogen levels, straw inventory by sire, thaw discipline — the analogue of bin-entry/feed-hazard precision in [[livestock-systems#Welfare and husbandry]].
4. **Incoming-stock isolation.** Quarantine exists as a flag, but not the pen, chore-order (sick-last), boot/coverall, and 21–30 day observation protocol workers must follow.
5. **Visitor/vehicle biosecurity.** Visitor log, boot wash, truck disinfection, rendering-truck routing, show/sale-return isolation. Dead-stock pickup scheduling links to disposal compounding in [[livestock-systems#Welfare and husbandry]] and waste deadlines in [[environmental-systems#Waste handling]].
6. **Weighing and drafting.** Regular weigh sessions (birth/weaning/pre-breeding/sale), scale calibration, drench/draft decisions that update rations in [[livestock-systems#Nutrition and growth]] and sale timing in [[tool-plumbing#Livestock sales and processing]].
7. **Hoof/foot and parasite seasons.** Scheduled trimming crush days, footbath maintenance, FEC-directed drench vs blanket drench (anthelmintic resistance angle parallel to spray resistance in [[compliance-trade#Application label checks]]).
8. **Bedding/ventilation/lighting daily care.** Bedding depth, pack management, ventilation curtain/fan settings, heat-abatement sprinklers — distinct from housing-type bands in [[community-welfare#Housing and pasture]].

## Animal care at stake

Reproductive rate drives enterprise profit more than almost any other variable; missed heats, poor AI timing, and late preg diagnosis waste a full year. Lameness, parasites, and mastitis are early-detection diseases — the benchmark currently prices treatment but not the detection labor. Biosecurity lapses convert one purchased animal into whole-herd standstill under [[livestock-systems#Movement, processing, and reportables]].

## Implementation sketch

- **State seams:** `vetCalendar` (booked visits, preg-check results), `semenInventory`, `biosecurityLog` (visitors, vehicle washes, isolation pens), `weighSessions`. Mirror bounded-record patterns in [[state-seams#Herds, community, and compliance]] and [[invariants#Livestock and community]].
- **Tools:** `book_vet_visit`, `record_heat`, `book_ai_tech`, `log_biosecurity_visit`, `record_weigh_session`, `schedule_trimming_day`, `choose_mortality_method` (compost/render/bury with cost/setback). Skill-gate like [[livestock-systems#Preventive herd health]] and grade instructions via [[engine-support#Timing and task assignment]].
- **Night passes:** gestation/heat-cycle advance already in [[livestock-systems#Genetics and breeding]]; add detection-probability multiplier from effort, semen viability decay, isolation countdown, visitor-pathogen introduction roll on a dedicated RNG stream per [[design-decisions#Determinism first]].
- **Ledger:** vet call-out fees, tech fees per head, nitrogen refills, lab fees via [[finance#Ledger]]; mortality method via waste/disposal paths in [[environmental-systems#Waste handling]].
- **Accelerators:** [[tool-catalog#Field and animals]], [[tool-plumbing#Livestock tools]], [[scheduler#Supervisor hierarchy]] (vet-day muster delegation), [[compliance-trade#Records and logbooks]].

## Agent test

"Autumn breeding: 60 cows, 45-day season, AI + cleanup bull. Book vet, roster heat checks, manage semen tank, isolate 10 purchased heifers, hit preg-check coverage without overtime blowout."
