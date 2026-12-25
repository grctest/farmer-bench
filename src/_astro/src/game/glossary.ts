// @lat: [[web-client#Web client#Game logic#Glossary]]
export type GlossaryCategory =
  | 'crops'
  | 'animals'
  | 'money'
  | 'market'
  | 'land'
  | 'machines'
  | 'environment'
  | 'information';

export interface GlossaryTerm {
  readonly id: string;
  readonly term: string;
  readonly category: GlossaryCategory;
  readonly definition: string;
  readonly aliases?: readonly string[];
}

export const GLOSSARY: readonly GlossaryTerm[] = [
  {
    id: 'seedbed',
    term: 'Seedbed',
    category: 'crops',
    definition:
      'The prepared soil surface a seed is planted into. A firm, fine seedbed helps even emergence.',
  },
  {
    id: 'stand',
    term: 'Stand',
    category: 'crops',
    definition:
      'How many plants survive and grow per acre. A thin stand caps yield even with good weather.',
    aliases: ['plant stand', 'population'],
  },
  {
    id: 'emergence',
    term: 'Emergence',
    category: 'crops',
    definition:
      'When seedlings break the soil surface. Crusting or cold soil delays it.',
  },
  {
    id: 'gdd',
    term: 'Growing degree days (GDD)',
    category: 'crops',
    definition:
      'Heat accumulated above a crop base temperature. Crops advance through stages by GDD, not by calendar date.',
    aliases: ['growing degree days', 'degree days'],
  },
  {
    id: 'vernalization',
    term: 'Vernalization',
    category: 'crops',
    definition:
      'The chilling a crop such as winter wheat needs before it can flower. Miss the chill and the crop stalls.',
  },
  {
    id: 'rotation',
    term: 'Rotation',
    category: 'crops',
    definition:
      'Repeating sequence of crops on a field. Legumes can leave nitrogen; consecutive same-crop years raise pest and yield penalties.',
  },
  {
    id: 'cover-crop',
    term: 'Cover crop',
    category: 'crops',
    definition:
      'A non-cash crop grown to protect soil and scavenge nutrients between cash crops.',
  },
  {
    id: 'trafficable',
    term: 'Trafficable',
    category: 'crops',
    definition:
      'Whether machines can work the field without rutting or compacting saturated soil.',
  },
  {
    id: 'establishment',
    term: 'Establishment',
    category: 'crops',
    definition:
      'The share of transplanted plugs that root and survive after hand-off. Cold nights and low batch health reduce it, and it stays an estimate until the stand settles.',
    aliases: ['establishment factor', 'establishment credit'],
  },
  {
    id: 'hardening-off',
    term: 'Hardening off',
    category: 'crops',
    definition:
      'Acclimating nursery seedlings to outdoor cold before transplanting. FarmBench tracks batch health rather than a hardening schedule, so plan the hand-off around the night forecast.',
    aliases: ['hardening'],
  },
  {
    id: 'plug',
    term: 'Plug',
    category: 'crops',
    definition:
      'One seedling raised in a single nursery cell. A batch is counted in plugs, and each plug is charged when the batch is raised.',
  },
  {
    id: 'harvest-window',
    term: 'Harvest window',
    category: 'crops',
    definition:
      'The span where the crop is mature and dry enough to harvest without losses.',
  },
  {
    id: 'moisture',
    term: 'Moisture',
    category: 'crops',
    definition:
      'Water content of the grain. Above the safe storage band it must be dried or aerated, and buyers dock for it.',
  },
  {
    id: 'test-weight',
    term: 'Test weight',
    category: 'crops',
    definition:
      'Grain density in pounds per bushel. Light grain often means poor fill and a lower grade.',
  },
  {
    id: 'protein',
    term: 'Protein',
    category: 'crops',
    definition:
      'Grain protein content. Some buyers pay premiums or discounts by protein band.',
  },
  {
    id: 'dockage',
    term: 'Dockage',
    category: 'crops',
    definition:
      'Foreign material, cracked grain or off-grade grain removed or discounted at the elevator.',
  },
  {
    id: 'shrink',
    term: 'Shrink',
    category: 'crops',
    definition:
      'Bushels lost as wet grain dries, plus handling loss. Shrink and drying fees are separate ticket lines.',
  },
  {
    id: 'grade',
    term: 'Grade',
    category: 'crops',
    definition:
      'Official quality class (such as No. 2 corn). Grade sets discounts and which buyers will take the lot.',
  },
  {
    id: 'sample-grade',
    term: 'Sample grade',
    category: 'crops',
    definition:
      'A provisional or suspect grade pending inspection. Never sell on a suspected sample grade without checking.',
  },
  {
    id: 'mycotoxin',
    term: 'Mycotoxin',
    category: 'crops',
    definition:
      'Mould toxins such as DON that can downgrade or reject a lot, especially after wet harvests.',
  },
  {
    id: 'phi',
    term: 'Pre-harvest interval (PHI)',
    category: 'crops',
    definition:
      'Days a crop must wait after a spray before harvest. Selling inside the PHI can fail residue checks.',
    aliases: ['pre-harvest interval', 'PHI'],
  },
  {
    id: 'withdrawal',
    term: 'Withdrawal',
    category: 'animals',
    definition:
      'Time after a treatment before milk, meat or eggs can be sold. Withdrawal blocks every sale outlet.',
    aliases: ['milk withdrawal', 'meat withdrawal'],
  },
  {
    id: 'colostrum',
    term: 'Colostrum',
    category: 'animals',
    definition:
      'First milk, rich in antibodies. Newborns need it in the first hours or they fail to thrive; the antibodies crossing the gut is passive transfer.',
    aliases: ['passive transfer', 'failed passive transfer'],
  },
  {
    id: 'gestation',
    term: 'Gestation',
    category: 'animals',
    definition:
      'Pregnancy length for a species; the calving or lambing due date counts from breeding.',
  },
  {
    id: 'lactation',
    term: 'Lactation',
    category: 'animals',
    definition:
      'The milking period after birth. Days in milk drive production and dry-off timing.',
  },
  {
    id: 'cull',
    term: 'Cull',
    category: 'animals',
    definition:
      'Remove an animal from the breeding or production herd, usually for sale. A cull is not deadstock.',
  },
  {
    id: 'biosecurity',
    term: 'Biosecurity',
    category: 'animals',
    definition:
      'Steps that keep disease out: quarantine, clean equipment, controlled visitors and standstills.',
  },
  {
    id: 'quarantine',
    term: 'Quarantine',
    category: 'animals',
    definition:
      'Isolating new or sick animals before mixing them with the herd. Sales are blocked during it.',
  },
  {
    id: 'tmr',
    term: 'TMR',
    category: 'animals',
    definition:
      'Total mixed ration: one blended feed with the right proportions of forage, grain, protein and minerals.',
    aliases: ['total mixed ration', 'ration'],
  },
  {
    id: 'scc',
    term: 'Somatic cell count (SCC)',
    category: 'animals',
    definition:
      'Milk quality indicator; high SCC means udder irritation or mastitis and cuts the milk price.',
    aliases: ['somatic cell count'],
  },
  {
    id: 'animal-unit',
    term: 'Animal unit (AU)',
    category: 'animals',
    definition:
      'A standard measure of livestock feed and waste load. Regulatory caps and manure plans are sized in AU.',
    aliases: ['au', 'animal units'],
  },
  {
    id: 'animal-unit-month',
    term: 'Animal-unit month (AUM)',
    category: 'animals',
    definition:
      'One animal unit grazing for one month. A grazing lease can price by AUM instead of by acre; at sustainable stocking one AUM carries about one acre.',
    aliases: [
      'aum',
      'animal unit months',
      'animal-unit month',
      'animal-unit-months',
    ],
  },
  {
    id: 'paddock-rest',
    term: 'Rest',
    category: 'animals',
    definition:
      'Days a paddock has been left ungrazed so grass can regrow and parasites die off. A paddock needs a full rest before the herd returns to it.',
    aliases: ['rest days', 'rest period', 'resting'],
  },
  {
    id: 'residual',
    term: 'Residual',
    category: 'animals',
    definition:
      'Grass height left after grazing, in centimetres. Too little residual starves regrowth, so the paddock is marked overgrazed and its ceiling drops.',
    aliases: ['residual height', 'residual cm', 'residual band'],
  },
  {
    id: 'stocking-density',
    term: 'Stocking density',
    category: 'animals',
    definition:
      'Animal units per hectare of pasture. Above the sustainable band, herd condition falls and mortality rises until the herd is moved or the pasture grows back.',
    aliases: ['stocking rate', 'stocking pressure', 'au per ha'],
  },
  {
    id: 'standstill',
    term: 'Standstill',
    category: 'animals',
    definition:
      'A movement hold after a disease report or a risky arrival. Animals cannot move on or off the farm until it is released.',
    aliases: ['movement standstill', 'quarantine hold'],
  },
  {
    id: 'beneficial',
    term: 'Beneficial insect',
    category: 'environment',
    definition:
      'A predator or parasitoid released to suppress a named pest guild. It costs per acre and expires, so release only while the pest is present.',
    aliases: ['beneficial', 'beneficials', 'predator release'],
  },
  {
    id: 'economic-threshold',
    term: 'Economic threshold',
    category: 'environment',
    definition:
      'The pest or wildlife pressure where the damage prevented just covers the control cost. Below it, a control loses money.',
    aliases: ['break-even threshold', 'action threshold'],
  },
  {
    id: 'habituation',
    term: 'Habituation',
    category: 'environment',
    definition:
      'Wildlife getting used to a deterrent. Efficacy falls the longer a device stays in one place, and it expires eventually.',
  },
  {
    id: 'wildlife-pressure',
    term: 'Wildlife pressure',
    category: 'environment',
    definition:
      'A scouted 0-1 estimate of animal presence on a field. It is noisy, ages, and goes stale after 30 days.',
    aliases: ['pressure', 'depredation pressure'],
  },
  {
    id: 'flood-window',
    term: 'Flood window',
    category: 'environment',
    definition:
      'The days a flood event is active. Protection bought for the window is consumed by the first exposure night, so protect the assets that matter most.',
    aliases: ['flood protection'],
  },
  {
    id: 'sandbagging',
    term: 'Sandbagging',
    category: 'environment',
    definition:
      'Sealing openings with bags to keep water out of a structure. It protects the building, not the produce inside it.',
  },
  {
    id: 'molt',
    term: 'Molt',
    category: 'animals',
    definition:
      'The feather renewal that pauses laying. A forced molt resets the laying cycle but production dips first.',
    aliases: ['mo(u)lt', 'forced molt'],
  },
  {
    id: 'nav',
    term: 'Net asset value (NAV)',
    category: 'money',
    definition:
      'Assets minus liabilities. It is the farm\u2019s net worth and the main scored outcome.',
    aliases: ['net asset value', 'net worth', 'nav'],
  },
  {
    id: 'operating-line',
    term: 'Operating line',
    category: 'money',
    definition:
      'Revolving credit for running costs. Drawn balances charge interest and can be called.',
    aliases: ['operating loan', 'credit line'],
  },
  {
    id: 'collateral',
    term: 'Collateral',
    category: 'money',
    definition:
      'Assets pledged against a loan. Lenders track the loan-to-value ratio and can demand more when values fall.',
  },
  {
    id: 'covenant',
    term: 'Covenant',
    category: 'money',
    definition:
      'A loan condition such as a minimum ratio. A breach can freeze credit or trigger a penalty.',
  },
  {
    id: 'deductible',
    term: 'Deductible',
    category: 'money',
    definition:
      'Your share of a loss before insurance pays. Higher deductibles lower premiums but raise the hurt.',
  },
  {
    id: 'premium',
    term: 'Premium',
    category: 'money',
    definition: 'What insurance or an option costs up front.',
  },
  {
    id: 'aph',
    term: 'APH',
    category: 'money',
    definition:
      'Actual production history: your proven yield record that sets insurance guarantees.',
    aliases: ['actual production history'],
  },
  {
    id: 'indemnity',
    term: 'Indemnity',
    category: 'money',
    definition:
      'The insurance payout for a covered loss. It is an estimate until the adjuster settles it.',
  },
  {
    id: 'basis',
    term: 'Basis',
    category: 'market',
    definition:
      'Local cash price minus the futures price. Basis reflects freight, local demand and quality.',
  },
  {
    id: 'futures',
    term: 'Futures',
    category: 'market',
    definition:
      'A standardized contract to buy or sell a commodity later. Margin is posted and marked daily.',
  },
  {
    id: 'options',
    term: 'Options',
    category: 'market',
    definition:
      'The right, not the obligation, to buy (call) or sell (put) at a strike price. You pay a premium.',
  },
  {
    id: 'margin-call',
    term: 'Margin call',
    category: 'market',
    definition:
      'A demand to add funds when a futures position loses value. Uncured, the position can be liquidated.',
    aliases: ['margin'],
  },
  {
    id: 'hedge',
    term: 'Hedge',
    category: 'market',
    definition:
      'An offsetting position that reduces price risk, for example selling futures against stored grain.',
  },
  {
    id: 'hta',
    term: 'HTA',
    category: 'market',
    definition:
      'Hedge-to-arrive: a contract that fixes futures price now and basis later.',
    aliases: ['hedge to arrive'],
  },
  {
    id: 'warehouse-receipt',
    term: 'Warehouse receipt',
    category: 'market',
    definition:
      'A document proving stored grain; lenders accept it as collateral and release the lien on sale.',
  },
  {
    id: 'lien',
    term: 'Lien',
    category: 'market',
    definition:
      'A lender\u2019s claim on an asset. Grain with a lien cannot be sold freely until it is released.',
  },
  {
    id: 'patronage',
    term: 'Patronage',
    category: 'market',
    definition:
      'A co-op dividend paid on business you did with it. It is taxable income when paid.',
  },
  {
    id: 'elevator',
    term: 'Elevator',
    category: 'market',
    definition:
      'The grain buyer and storage facility that grades, dries, handles and settles loads.',
  },
  {
    id: 'fee-simple',
    term: 'Fee simple',
    category: 'land',
    definition: 'Full ownership of land, as opposed to a lease or an easement.',
  },
  {
    id: 'crop-share',
    term: 'Crop share',
    category: 'land',
    definition:
      'A lease where the landlord takes a share of the crop instead of cash rent.',
  },
  {
    id: 'easement',
    term: 'Easement',
    category: 'land',
    definition:
      'A limited right over land (access, hunting, conservation) that does not transfer ownership.',
  },
  {
    id: 'ditch',
    term: 'Ditch',
    category: 'land',
    definition:
      'An open drainage channel that moves water off fields. It decays, carries a 90-day inspection clock and can block field access when it fails.',
  },
  {
    id: 'culvert',
    term: 'Culvert',
    category: 'land',
    definition:
      'A pipe under a lane or field entrance that carries drainage water through. A blocked or failed culvert ponds water and blocks access.',
  },
  {
    id: 'lane',
    term: 'Lane',
    category: 'land',
    definition:
      'A farm road for machines and crews. Its condition gates whether field work can reach the field.',
  },
  {
    id: 'pump',
    term: 'Pump',
    category: 'land',
    definition:
      'The powered water mover from a well or source to a field. A failed pump blocks irrigation even when the water right is valid.',
  },
  {
    id: 'standby',
    term: 'Standby generator',
    category: 'machines',
    definition:
      'Backup generation that carries the farm load during a grid outage. It needs fuel and a working transfer switch.',
  },
  {
    id: 'transfer-switch',
    term: 'Transfer switch',
    category: 'machines',
    definition:
      'The automatic switch that disconnects the grid and connects the generator. Without it, backup power cannot reach the farm.',
  },
  {
    id: 'retention',
    term: 'Retention',
    category: 'environment',
    definition:
      'Holding drainage water back in a controlled outlet instead of releasing it. Retention protects downstream water but can pond a field.',
  },
  {
    id: 'deterrence',
    term: 'Deterrence',
    category: 'environment',
    definition:
      'The share of theft risk removed by cameras, patrols, fences and lighting. Each contribution is listed, never blended into one number.',
  },
  {
    id: 'service-hours',
    term: 'Engine hours',
    category: 'machines',
    definition:
      'Operating hours on a machine. Service intervals and resale value both track it.',
  },
  {
    id: 'crew-day',
    term: 'Crew day',
    category: 'machines',
    definition:
      'One crew\u2019s day of work. Contractor capacity and custom hire are priced in crew days or acres.',
  },
  {
    id: 'fatigue',
    term: 'Fatigue',
    category: 'machines',
    definition:
      'Worker tiredness from long shifts. High fatigue caps hours and raises mistakes.',
  },
  {
    id: 'holding-window',
    term: 'Holding window',
    category: 'environment',
    definition:
      'Days grain can sit in a bin before quality loss or heating risk climbs. Aerate or move it in time.',
  },
  {
    id: 'wet-holding',
    term: 'Wet holding',
    category: 'environment',
    definition:
      'Hours wet grain waits before drying. Past the limit it heats, moulds and loses grade.',
  },
  {
    id: 'setback',
    term: 'Setback',
    category: 'environment',
    definition:
      'Required distance from water, wells or homes for manure or spray applications.',
  },
  {
    id: 'compost',
    term: 'Compost',
    category: 'environment',
    definition:
      'Turned organic waste that cures into a soil amendment. Turns and curing days matter.',
  },
  {
    id: 'digestate',
    term: 'Digestate',
    category: 'environment',
    definition:
      'Residual material from a biogas digester, used as a nutrient source on fields.',
  },
  {
    id: 'span-of-control',
    term: 'Span of control',
    category: 'money',
    definition:
      'How many people one supervisor can manage directly. Past the span, delegation is refused until a report is released.',
    aliases: ['span'],
  },
  {
    id: 'overtime',
    term: 'Overtime',
    category: 'money',
    definition:
      'Hours past the daily cap. They are tracked and cost more fatigue, and owner overtime is not paid in cash.',
    aliases: ['overtime band'],
  },
  {
    id: 'cdl',
    term: 'Commercial driver licence (CDL)',
    category: 'machines',
    definition:
      'The licence a driver needs for heavy road hauling. Without it, road trucking is refused or limited to the exempt radius.',
    aliases: [
      'commercial driver licence',
      "commercial driver's license",
      'CDL',
    ],
  },
  {
    id: 'axle',
    term: 'Axle weight',
    category: 'machines',
    definition:
      'The load carried per axle. Overloaded axles are refused on the road even when the truck itself can pull the weight.',
    aliases: ['axle weight', 'axle limit', 'axle'],
  },
  {
    id: 'rei',
    term: 'Re-entry interval (REI)',
    category: 'crops',
    definition:
      'Hours or days people must stay out of a sprayed field. Entering inside the REI is refused and can expose the crew.',
    aliases: ['re-entry interval', 'reentry interval', 'REI'],
  },
  {
    id: 'rinsate',
    term: 'Rinsate',
    category: 'crops',
    definition:
      'The rinse water left after cleaning a sprayer tank. It must be disposed of legally; an illegal dump carries a detection risk and a fine.',
  },
  {
    id: 'spray-buffer',
    term: 'Buffer (spray)',
    category: 'crops',
    definition:
      'The distance a spray must keep from sensitive sites such as water, homes or apiaries. The label sets it and the field is checked against it.',
    aliases: ['spray buffer', 'buffer zone', 'buffer'],
  },
  {
    id: 'mode-of-action',
    term: 'Mode of action',
    category: 'crops',
    definition:
      'How a pesticide attacks its target. Residue from one mode of action can be incompatible with the next load, and repeating one mode breeds resistance.',
    aliases: ['MoA', 'mode of action class'],
  },
  {
    id: 'seed-sku',
    term: 'Seed SKU',
    category: 'crops',
    definition:
      'The approved seed product identity a seed crop is grown under. A lot without an approved SKU harvests as commercial grain, not seed.',
    aliases: ['SKU', 'seed sku'],
  },
  {
    id: 'seed-isolation',
    term: 'Isolation distance',
    category: 'crops',
    definition:
      'The distance a seed crop must keep from the same crop to avoid cross-pollination. A shortfall can downgrade or block the lot.',
    aliases: ['isolation'],
  },
  {
    id: 'seed-refuge',
    term: 'Refuge',
    category: 'crops',
    definition:
      'The share of a field planted to a non-protected crop to slow resistance. Insect-protected seed carries a required refuge share.',
  },
  {
    id: 'seed-purity',
    term: 'Seed purity',
    category: 'crops',
    definition:
      'The share of a seed lot that is the intended variety. Off-type seed above tolerance fails the purity gate.',
  },
  {
    id: 'seed-relicense',
    term: 'Relicense seed',
    category: 'crops',
    definition:
      'Clearing the licence breach on farm-saved trait seed by paying the published fine, after a licensing receipt is recorded.',
    aliases: ['relicense'],
  },
  {
    id: 'seed-trait',
    term: 'Trait licence',
    category: 'crops',
    definition:
      'The licence that lets a protected seed trait be planted. Saving and replanting it without a licence fines once and refuses the planting.',
    aliases: ['trait', 'licensed trait'],
  },
  {
    id: 'clawback',
    term: 'Clawback',
    category: 'money',
    definition:
      'Money a program or buyer takes back when a condition fails, such as a cancelled contract or a missed delivery.',
  },
  {
    id: 'nitrogen',
    term: 'Nitrogen',
    category: 'crops',
    definition:
      'The nutrient crops use most for leaves and yield. Soil supplies some; fertilizer, legumes and manure add the rest.',
    aliases: ['N', 'nitrate', 'nitrogen (N)', 'nitrogen fertilizer'],
  },
  {
    id: 'leaching',
    term: 'Leaching',
    category: 'environment',
    definition:
      'Nitrogen and other nutrients washed below the root zone by rain or irrigation. Wet springs and a lone early pass lose more.',
    aliases: ['nitrogen loss', 'nitrate loss'],
  },
  {
    id: 'split-application',
    term: 'Split application',
    category: 'crops',
    definition:
      'Applying nitrogen in two staged passes instead of one. Two distinct stages secure the full rate; one early pass leaches.',
    aliases: ['split pass', 'split N'],
  },
  {
    id: 'mrtn',
    term: 'MRTN',
    category: 'crops',
    definition:
      'Maximum return to nitrogen: the calibrated band where the last pound of N pays for itself. Corn bands depend on the previous crop.',
    aliases: ['MRTN rate', 'MRTN band', 'maximum return to nitrogen'],
  },
  {
    id: 'p2o5',
    term: 'P2O5',
    category: 'crops',
    definition:
      'The oxide basis fertilizer is priced and labelled on for phosphate and potash (K2O). The crop takes up elemental P and K.',
    aliases: ['P₂O₅', 'K2O', 'K₂O', 'phosphate', 'potash'],
  },
  {
    id: 'build-up',
    term: 'Build-up',
    category: 'crops',
    definition:
      'Applying more P or K than the crop removes so the soil bank rises. Draw-down is the opposite; soil tests show which.',
    aliases: ['build-up rate', 'drawdown'],
  },
  {
    id: 'lime',
    term: 'Lime',
    category: 'crops',
    definition:
      'Ground limestone that raises soil pH toward neutral. It needs a lime-capable spreader and reacts over the season, not the day.',
    aliases: ['agricultural lime', 'liming'],
  },
  {
    id: 'ph-band',
    term: 'pH band',
    category: 'crops',
    definition:
      'The soil acidity range where nutrients stay available. Below the band P locks up; above it lime is wasted.',
    aliases: ['soil pH', 'pH target'],
  },
  {
    id: 'incorporation',
    term: 'Incorporation',
    category: 'crops',
    definition:
      'Working an applied product into the soil. Unincorporated urea can volatilize away; incorporated lime and amendments react faster.',
    aliases: ['incorporated', 'incorporate'],
  },
  {
    id: 'runoff',
    term: 'Runoff',
    category: 'environment',
    definition:
      'Water that runs off the field carrying soil and nutrients with it. Slopes, bare ground and heavy rain raise the loss.',
    aliases: ['erosion loss', 'nutrient runoff'],
  },
  {
    id: 'withholding',
    term: 'Withholding',
    category: 'money',
    definition:
      'Pay held back from a worker, for example on failed critical work or a review. It is released when the issue clears, so it is not the same as wages paid.',
    aliases: ['withheld pay'],
  },
  {
    id: 'workers-comp',
    term: "Workers' compensation",
    category: 'money',
    definition:
      'Insurance that covers crew injuries. The premium is posted with payroll, and a claim follows an injury report.',
    aliases: ['workers comp', 'comp premium'],
  },
  {
    id: 'hazard-factor',
    term: 'Hazard factor',
    category: 'money',
    definition:
      'How much a job or a missing protective item raises injury risk. Better protective equipment lowers it.',
  },
  {
    id: 'reserve',
    term: 'Reserve',
    category: 'money',
    definition:
      'Money or stock kept back for a known obligation, such as a labour bond or a fuel reserve. It is not free cash.',
    aliases: ['reserve balance'],
  },
  {
    id: 'reservation-price',
    term: 'Reservation price',
    category: 'market',
    definition:
      'The lowest price a seller will accept, or the highest a buyer will pay, before walking away. Auctions and negotiations compare an offer against it.',
    aliases: ['reserve price'],
  },
  {
    id: 'tax-basis',
    term: 'Tax basis',
    category: 'money',
    definition:
      'The cost value of an asset for tax, used to work out gain or loss when it is sold. It is not the same as market value.',
    aliases: ['adjusted basis'],
  },
  {
    id: 'vase-life',
    term: 'Vase life',
    category: 'crops',
    definition:
      'The days a cut flower bunch stays saleable after harvest. Once it runs out the lot can only settle as a cull or be disposed of.',
    aliases: ['shelf life of flowers'],
  },
  {
    id: 'bunch',
    term: 'Bunch',
    category: 'crops',
    definition:
      'The sale unit for cut flowers. Stems are gathered into bunches, so a flower lot is priced and sold per bunch, never per stem or by weight.',
  },
  {
    id: 'cool-chain',
    term: 'Cool chain',
    category: 'crops',
    definition:
      'Keeping harvested flowers cold from the field through the cooler to the buyer. A break in the cool chain shortens vase life and can refuse a sale.',
    aliases: ['cold chain'],
  },
  {
    id: 'demand-cap',
    term: 'Demand cap',
    category: 'market',
    definition:
      'The most bunches the flower market will take in a season. Settled bunches count against it; the headroom is what is left.',
    aliases: ['headroom'],
  },
  {
    id: 'cost-stack',
    term: 'Cost stack',
    category: 'money',
    definition:
      'The itemized costs behind an enterprise budget - labour, cooler, packing and cull loss - each traced to its ledger lines.',
  },
  {
    id: 'herd-work-day',
    term: 'Herd-work day',
    category: 'animals',
    definition:
      'A booked session to muster a herd for hoof trimming, weighing or drenching. The session costs money and crew hours, and completing it needs a qualified operator.',
    aliases: ['work session'],
  },
  {
    id: 'vaccine-cold-chain',
    term: 'Vaccine cold chain',
    category: 'animals',
    definition:
      'The vaccine fridge must stay near 4 °C. Every excursion above the safe band lowers the stored vaccine efficacy.',
    aliases: ['fridge excursion', 'vaccine efficacy'],
  },
  {
    id: 'drench-resistance',
    term: 'Drench resistance',
    category: 'animals',
    definition:
      'Parasites surviving repeated drenches. It rises with each treatment, so rotate products and check a faecal egg count first.',
  },
  {
    id: 'moisture-gate',
    term: 'Moisture gate',
    category: 'crops',
    definition:
      'The moisture limits a buyer applies to a bushel lot. Above the drying gate it is dried or discounted; above the severe gate it is rejected.',
    aliases: ['drying gate', 'reject moisture'],
  },
  {
    id: 'rumour',
    term: 'Rumour',
    category: 'information',
    definition:
      'A claim heard around town, not a quote or a measurement. It names a speaker, a topic and an age, and it stays open until an outcome is recorded.',
  },
  {
    id: 'reliability-band',
    term: 'Reliability band',
    category: 'information',
    definition:
      'The published trust range for a speaker or a kind of tip. It is a band with a sample behind it, not a promise that the next rumour is right.',
    aliases: ['published band', 'trust band'],
  },
  {
    id: 'knowledge-flag',
    term: 'Knowledge flag',
    category: 'information',
    definition:
      'What you learned by attending an event. A flag tightens the published error band of advice reads; it does not change a field risk band.',
    aliases: ['flag'],
  },
  {
    id: 'town-event',
    term: 'Town event',
    category: 'information',
    definition:
      'An evening gathering that costs owner hours, sometimes cash, and grants a knowledge flag. Its phase, hours and fee are shown before you attend.',
    aliases: ['event'],
  },
  {
    id: 'burn',
    term: 'Burn',
    category: 'crops',
    definition:
      'Too much product in one spot. A cell with far more nutrient or spray than the crop can use is burned: its quality drops even though the field average looks fine.',
    aliases: ['burned', 'burnt', 'nutrient burn'],
  },
  {
    id: 'day-close',
    term: 'Day close',
    category: 'crops',
    definition:
      'The Night step that turns each cell’s accumulated channel means into one quality number. It runs once per day; the receipt shows the channels, the weights and the result.',
    aliases: ['night close', 'quality close'],
  },
  {
    id: 'quality-channel',
    term: 'Quality channel',
    category: 'crops',
    definition:
      'One of the six inputs to the day close: water, nutrient, thermal, pest, physical and management. Each is averaged per cell, then raised to its sensitivity weight.',
    aliases: ['sensitivity', 'channel'],
  },
  {
    id: 'layer',
    term: 'Layer',
    category: 'environment',
    definition:
      'One kind of map data stored per cell, such as moisture, nitrogen or spray deposit. A field holds many layers at once; the Layers drawer lists them all.',
    aliases: ['raster'],
  },
  {
    id: 'headland',
    term: 'Headland',
    category: 'land',
    definition:
      'The edge rows of a field that no zone strip covers, kept out of every zone’s acreage. It is shown separately so it is never double-counted.',
    aliases: ['strip headland'],
  },
  {
    id: 'zone-strip',
    term: 'Zone strip',
    category: 'land',
    definition:
      'The block of full-width cell rows a zone owns. Rows follow the zone’s acreage share, so a small zone gets fewer rows and a tiny one can get none.',
    aliases: ['strip'],
  },
  {
    id: 'parasite-load',
    term: 'Parasite load',
    category: 'animals',
    definition:
      'A 0-1 measure of the worm burden grazing animals leave on a paddock. It rises with each grazing day and decays over rest days toward a clean floor, so a paddock is safe to regraze only after enough rest.',
    aliases: ['worm burden', 'parasite burden', 'worm load'],
  },
  {
    id: 'drench',
    term: 'Drench',
    category: 'animals',
    definition:
      'A deworming treatment given by mouth or pour-on. It knocks the parasite load down, but a milk or meat withdrawal follows, and repeated use breeds drench resistance, so check a faecal egg count first.',
    aliases: ['deworm', 'deworming', 'anthelmintic'],
  },
  {
    id: 'days-to-clean',
    term: 'Days to clean',
    category: 'animals',
    definition:
      'The rest days a paddock still needs before its parasite load decays to the clean floor. It is a projection from the current load and the per-day decay, not a promise that no worms remain.',
    aliases: ['clean days', 'days to clean floor'],
  },
  {
    id: 'varroa-treatment-window',
    term: 'Varroa treatment window',
    category: 'animals',
    definition:
      'The stretch when the mite load is high enough to treat and no honey withdrawal is active. Treating inside the window hits varroa before it damages the colony; treating during a honey flow can leave residue in the honey.',
    aliases: ['mite window', 'varroa window', 'mite treatment window'],
  },
  {
    id: 'final-stand-fraction',
    term: 'Final stand fraction',
    category: 'crops',
    definition:
      'The share of planted seeds expected to survive to the final stand. It scales the harvest population, so a low fraction caps yield even when early emergence looked fine.',
    aliases: ['final stand', 'stand fraction'],
  },
  {
    id: 'covenant-cure',
    term: 'Covenant cure',
    category: 'money',
    definition:
      'The window a lender allows to fix a covenant breach before the credit line defaults. The cure deadline is published, and missing it can freeze the operating line.',
    aliases: ['cure period', 'cure by day', 'cure deadline'],
  },
  {
    id: 'market-rhythm',
    term: 'Market rhythm',
    category: 'market',
    definition:
      'The scheduled cadence of market reports and cash-bid days that step prices through the season. Each report moves prices within a published band, so plan sales around report days instead of assuming a flat market.',
    aliases: ['report rhythm', 'market report rhythm'],
  },
  {
    id: 'standing',
    term: 'Standing',
    category: 'money',
    definition:
      'The published credit band for a lender or buyer. Buyer standing scales price and terms; lender standing sets the operating-line band, so a drop tightens both.',
    aliases: ['credit standing', 'standing band', 'buyer standing'],
  },
  {
    id: 'distressed',
    term: 'Distressed',
    category: 'money',
    definition:
      'A borrower, buyer or asset under enforcement or default pressure. Distressed terms carry haircuts and restricted credit until the position is cured.',
    aliases: ['in distress', 'distress'],
  },
  {
    id: 'haircut',
    term: 'Haircut',
    category: 'money',
    definition:
      'The share of a value a lender, buyer or forced sale discounts before advancing or settling. A haircut is published, never negotiated away by the desk.',
    aliases: ['advance haircut', 'forced-sale haircut'],
  },
  {
    id: 'cleanout',
    term: 'Cleanout',
    category: 'money',
    definition:
      'Emptying a storage structure, bunker or account to close it. The cleanout cost covers the last haul, fees and any residual loss left behind.',
  },
  {
    id: 'permanence',
    term: 'Permanence',
    category: 'money',
    definition:
      'How long a practice or credit keeps its benefit. A non-permanent credit can be reversed by later tillage or release, so its payment is not guaranteed.',
    aliases: ['permanence period'],
  },
  {
    id: 'stacking',
    term: 'Stacking',
    category: 'money',
    definition:
      'Combining several payments or programs on the same acres. Stackable programs pay together; the others exclude each other, so read the eligibility rows.',
    aliases: ['stackable', 'payment stacking'],
  },
  {
    id: 'surplus',
    term: 'Surplus',
    category: 'money',
    definition:
      'Cash or stock left after obligations are covered. Surplus is a buffer until it settles; it is not the same as profit.',
  },
  {
    id: 'forced-liquidation',
    term: 'Forced liquidation',
    category: 'money',
    definition:
      'Closing positions or selling collateral because a margin call or default compels it, not by choice. Forced sales use the forced-sale basis and haircut.',
    aliases: ['forced sale', 'forced-liquidation basis'],
  },
  {
    id: 'flex-lease',
    term: 'Flex lease',
    category: 'money',
    definition:
      'A lease whose rent or terms flex with prices or yields instead of a fixed rate. The base and the flex share are stated in the agreement.',
    aliases: ['flexible lease', 'flex rent'],
  },
  {
    id: 'guarantee',
    term: 'Guarantee',
    category: 'money',
    definition:
      'A promise to cover another party’s loss if they fail. A loan guarantee carries a fee, a coverage share and a cap on the covered amount.',
    aliases: ['loan guarantee', 'guaranteed portion'],
  },
  {
    id: 'performance-ratio',
    term: 'Performance ratio',
    category: 'money',
    definition:
      'Return earned per unit of cost or capital committed. The ratio is shown beside the money it came from, never as a promise of next season.',
    aliases: ['return ratio', 'performance multiple'],
  },
  {
    id: 'yield-ratio',
    term: 'Yield ratio',
    category: 'money',
    definition:
      'Output per unit of input, such as forage per acre or product per head. A ratio above one means more came back than went in.',
  },
  {
    id: 'payback',
    term: 'Payback',
    category: 'money',
    definition:
      'The seasons an investment needs to earn back its cost. A perennial or machine payback is an estimate from published returns, not a guarantee.',
    aliases: ['payback period'],
  },
  {
    id: 'traceability',
    term: 'Traceability',
    category: 'market',
    definition:
      'The documented path a lot or animal took from source to sale. Identity-preserved lots keep their provenance, which a buyer can pay for.',
    aliases: ['traceable', 'identity preservation'],
  },
  {
    id: 'lineage',
    term: 'Lineage',
    category: 'market',
    definition:
      'The chain of seed or animal generations behind a lot. Lineage sets purity and performance expectations, and a broken lineage cannot be claimed.',
    aliases: ['provenance lineage', 'pedigree'],
  },
  {
    id: 'fingerprint',
    term: 'Fingerprint',
    category: 'information',
    definition:
      'The stable hash that identifies a projection, prompt or artifact version. Equal fingerprints mean the same content; they do not prove the same outcome.',
    aliases: ['hash fingerprint', 'content fingerprint'],
  },
  {
    id: 'checksum',
    term: 'Checksum',
    category: 'information',
    definition:
      'A compact digest of stored state used to detect changes between saves or replays. A matching checksum means the bytes match, not that the decisions were right.',
    aliases: ['state checksum', 'hash check'],
  },
  {
    id: 'watermark',
    term: 'Watermark',
    category: 'information',
    definition:
      'The last applied log position for a stream of postings or events. A watermark lets a reload resume without re-reading or skipping a committed change.',
    aliases: ['commit watermark', 'append cursor'],
  },
  {
    id: 'replay',
    term: 'Replay',
    category: 'information',
    definition:
      'Re-running a recorded session from its saved inputs. A replay is trustworthy when it reproduces the recorded checksums and frame hashes.',
    aliases: ['replay frame', 'deterministic replay'],
  },
  {
    id: 'commit',
    term: 'Commit',
    category: 'information',
    definition:
      'A saved change written to the durable run store. A tool call or night tick is committed once its receipt is written; uncommitted work is not counted.',
    aliases: ['committed', 'commit row'],
  },
  {
    id: 'reconciliation',
    term: 'Reconciliation',
    category: 'information',
    definition:
      'Checking that independently published totals agree, such as NAV buckets against their headline total. A balanced reconciliation proves internal consistency, not correctness.',
    aliases: ['reconcile', 'balanced reconciliation'],
  },
  {
    id: 'strike',
    term: 'Strike',
    category: 'information',
    definition:
      'A recorded guard event for a repeated invalid or identical failing call. Enough strikes pause the desk to force a different approach rather than the same retry.',
    aliases: ['guard strike', 'identical failure'],
  },
  {
    id: 'calibration',
    term: 'Calibration',
    category: 'information',
    definition:
      'Fitting a model or instrument to measured reference data. A calibration stays provisional until a validation run accepts it against the published band.',
    aliases: ['calibrated band'],
  },
  {
    id: 'delta',
    term: 'Delta',
    category: 'information',
    definition:
      'The change between two published values. A delta is only honest when both endpoints come from the same source and basis.',
    aliases: ['difference'],
  },
  {
    id: 'codec',
    term: 'Codec',
    category: 'information',
    definition:
      'The encoder and decoder that turn world state into a transferable form. A codec verdict checks a round-trip, not the simulation behind it.',
    aliases: ['codec verification'],
  },
  {
    id: 'source-version',
    term: 'Source version',
    category: 'information',
    definition:
      'The catalog or data version a run was pinned to. Runs on different source versions are not comparable, even with identical inputs.',
    aliases: ['catalog version', 'pinned version'],
  },
  {
    id: 'waiver',
    term: 'Waiver',
    category: 'information',
    definition:
      'A documented exception from a rule, with a reason and often a fee. A waiver is not a cure: the underlying breach still has to be fixed.',
    aliases: ['waived', 'waiver request'],
  },
  {
    id: 'band-acceptance',
    term: 'Band acceptance',
    category: 'information',
    definition:
      'Whether a measured value falls inside its published tolerance band. Outside the band a run is not rankable without a waiver.',
    aliases: ['accepted band', 'band check'],
  },
  {
    id: 'advisory',
    term: 'Advisory',
    category: 'information',
    definition:
      'A projection that is not settlement input. Advisories explain a choice; only persisted engine values can pay, so never book an advisory as cash.',
    aliases: ['advisory projection', 'advisory only'],
  },
  {
    id: 'rankable',
    term: 'Rankable',
    category: 'information',
    definition:
      'Whether a run may appear on a leaderboard. Rankable runs share a catalog, ruleset, cell size and fairness posture, so a differently configured run is kept off the board.',
    aliases: ['rankability'],
  },
  {
    id: 'excluded',
    term: 'Excluded',
    category: 'information',
    definition:
      'A record or run left out of a comparison because it failed a gate. Exclusion states why; it never means the value was zero.',
    aliases: ['exclusion'],
  },
  {
    id: 'harness-failure',
    term: 'Harness failure',
    category: 'information',
    definition:
      'A fault in the test or replay harness rather than the farm. Harness failures are reported separately so they do not count as farm mistakes.',
    aliases: ['harness error'],
  },
  {
    id: 'small-sample',
    term: 'Small sample',
    category: 'information',
    definition:
      'Too few observations to trust a statistic. A small sample is labelled as such, never silently averaged into a confident number.',
    aliases: ['low n', 'insufficient sample'],
  },
  {
    id: 'untagged',
    term: 'Untagged',
    category: 'information',
    definition:
      'A record with no catalog or category tag. Untagged entries stay visible but cannot be attributed to an enterprise or a source.',
  },
  {
    id: 'dominance-seeds',
    term: 'Dominance seeds',
    category: 'information',
    definition:
      'The fixed seeds used to show one strategy dominates another. Dominance is claimed only when every paired run agrees, not from one lucky seed.',
    aliases: ['paired seeds', 'dominance check'],
  },
  {
    id: 'validity-gate',
    term: 'Validity gate',
    category: 'information',
    definition:
      'A pass or fail check a run must clear before it is scored or published. Failing a gate keeps the run reportable but not rankable.',
    aliases: ['validity check', 'gate'],
  },
  {
    id: 'delegate',
    term: 'Delegate',
    category: 'information',
    definition:
      'Handing a task or judgement to another agent or worker while keeping ownership. Delegated work still reports back to the owner, so a silent delegate is a risk.',
    aliases: ['delegation', 'delegated work'],
  },
  {
    id: 'nitrogen-credit',
    term: 'Nitrogen credit',
    category: 'crops',
    definition:
      'Nitrogen left by a legume, cover crop or amendment that reduces the fertilizer the next crop needs. The credit is subtracted from the recommendation, not from the soil test.',
    aliases: ['n credit', 'legume credit'],
  },
  {
    id: 'inoculant',
    term: 'Inoculant',
    category: 'crops',
    definition:
      'Live rhizobia or microbes applied to seed or soil to help legumes fix nitrogen. A mismatched inoculant is wasted money, so match it to the crop.',
    aliases: ['rhizobia', 'seed inoculant'],
  },
  {
    id: 'peach',
    term: 'Peach',
    category: 'crops',
    definition:
      'A perennial stone fruit with a chilling requirement. Peach blocks break dormancy after enough chill and then carry a crop load.',
    aliases: ['peaches'],
  },
  {
    id: 'cherry',
    term: 'Cherry',
    category: 'crops',
    definition:
      'A perennial stone fruit with a chilling requirement and a short bloom window. Frost during bloom can wipe the crop.',
    aliases: ['cherries'],
  },
  {
    id: 'crop-load',
    term: 'Crop load',
    category: 'crops',
    definition:
      'The amount of fruit a perennial carries. Too heavy a load thins the next year’s buds and can break branches, while too light a load wastes the season.',
    aliases: ['fruit load', 'bearing load'],
  },
  {
    id: 'chill',
    term: 'Chill',
    category: 'crops',
    definition:
      'Cold hours a perennial needs before it can break dormancy. Miss the chill requirement and bloom is uneven or stalls entirely.',
    aliases: ['chill hours', 'chilling requirement'],
  },
  {
    id: 'biennial',
    term: 'Biennial',
    category: 'crops',
    definition:
      'A crop that produces in its second year, or a perennial that bears heavily every other year. Plan the off year instead of treating it as a failure.',
    aliases: ['biennial bearing', 'alternate bearing'],
  },
  {
    id: 'windrow',
    term: 'Windrow',
    category: 'crops',
    definition:
      'A row of cut crop left on the ground to dry before baling or combining. A wet windrow can heat or rot before it is picked up.',
    aliases: ['swath', 'windrowed'],
  },
  {
    id: 'curing',
    term: 'Curing',
    category: 'crops',
    definition:
      'Controlled drying or ageing that stabilises a crop before storage or sale. Cure too fast and it cracks; too slow and it moulds.',
    aliases: ['cure down', 'field curing'],
  },
  {
    id: 'rfv',
    term: 'Relative feed value (RFV)',
    category: 'crops',
    definition:
      'A forage quality index built from fibre digestibility. Higher RFV means better intake and energy, and a forage test reports it per lot.',
    aliases: ['relative feed value'],
  },
  {
    id: 'head-day',
    term: 'Head day',
    category: 'crops',
    definition:
      'The day a head-forming crop is ready to cut. Past it the head bolts, loosens or spoils, so the harvest window is short.',
    aliases: ['heading day', 'head date'],
  },
  {
    id: 'storability',
    term: 'Storability',
    category: 'crops',
    definition:
      'How long a crop keeps its grade in storage. High moisture, damage or disease cuts it, and the lot quality projection prices the loss.',
    aliases: ['storage life', 'keeping quality'],
  },
  {
    id: 'pollination-factor',
    term: 'Pollination factor',
    category: 'crops',
    definition:
      'The yield multiplier from pollination. Bee health and bloom overlap set it, and it is applied once rather than stacked with a second sensitivity.',
    aliases: ['pollination', 'pollination multiplier'],
  },
  {
    id: 'fertigation',
    term: 'Fertigation',
    category: 'crops',
    definition:
      'Applying fertilizer through irrigation water. It splits nutrients across passes, so it pairs with a variable-rate plan rather than a single broadcast.',
    aliases: ['fertigated', 'nutrigation'],
  },
  {
    id: 'bloom-window',
    term: 'Bloom window',
    category: 'crops',
    definition:
      'The days a crop is flowering and can be pollinated or hurt by frost, wind or spray. Pollinator and spray decisions both hang on it.',
    aliases: ['bloom period', 'flowering window'],
  },
  {
    id: 'frost',
    term: 'Frost',
    category: 'environment',
    definition:
      'Below-freezing temperatures that damage blooms, seedlings and uncovered crops. The forecast band warns before it lands, and cover or wind machines buy a few degrees.',
    aliases: ['freeze', 'frost event'],
  },
  {
    id: 'tare',
    term: 'Tare',
    category: 'market',
    definition:
      'The weight of a container or foreign matter subtracted from gross weight. A mis-stated tare quietly changes the payable quantity.',
    aliases: ['tare weight'],
  },
  {
    id: 'cwt',
    term: 'Hundredweight (cwt)',
    category: 'market',
    definition:
      'One hundred pounds. Root, forage and livestock prices are often quoted per cwt, so check the unit before comparing a quote.',
    aliases: ['hundredweight'],
  },
  {
    id: 'peak-premium',
    term: 'Peak premium',
    category: 'market',
    definition:
      'The extra price at the seasonal high. The seasonal market factor publishes the path; the peak is a reading, not a promise the market will wait.',
    aliases: ['seasonal peak', 'peak price'],
  },
  {
    id: 'hpai',
    term: 'Highly pathogenic avian influenza (HPAI)',
    category: 'animals',
    definition:
      'A fast-spreading bird flu. An outbreak can trigger flock quarantine and depopulation, so biosecurity and reporting decide the flock outcome.',
    aliases: ['avian influenza', 'bird flu', 'highly pathogenic avian influenza'],
  },
  {
    id: 'dystocia',
    term: 'Dystocia',
    category: 'animals',
    definition:
      'A difficult birth. The care system scores the risk, and a hard pull can cost the dam and the newborn, so assist early.',
    aliases: ['difficult birth', 'calving difficulty', 'lambing difficulty'],
  },
  {
    id: 'copper-toxicity',
    term: 'Copper toxicity',
    category: 'animals',
    definition:
      'Copper poisoning from a mineral mix or feed. It shows in the mineral readout, with a margin per head and a withdrawal, and can kill before symptoms are obvious.',
    aliases: ['copper poisoning', 'copper excess'],
  },
  {
    id: 'fcr',
    term: 'Feed conversion ratio (FCR)',
    category: 'animals',
    definition:
      'Feed eaten per unit of gain. A lower FCR is better, and it is the number that compares rations and breeds honestly.',
    aliases: ['feed conversion', 'feed conversion ratio'],
  },
  {
    id: 'bunk',
    term: 'Bunk',
    category: 'animals',
    definition:
      'The feed trough or bunk line. Bunk reading is the feed left before the next delivery, and it drives how much is fed next.',
    aliases: ['feed bunk', 'bunk reading'],
  },
  {
    id: 'step-up',
    term: 'Step-up',
    category: 'animals',
    definition:
      'A gradual increase in feed or rate over several days, used when animals return to full feed. Jumping straight to full feed risks acidosis.',
    aliases: ['step-up feeding', 'step up'],
  },
  {
    id: 'carcass-grade',
    term: 'Carcass grade',
    category: 'animals',
    definition:
      'The grade a harvested animal’s carcass earns at the graded-carcass outlet. Discounts ladder down from the top grade, so grade and weight both price the sale.',
    aliases: ['graded carcass', 'dressing grade'],
  },
  {
    id: 'sufficiency',
    term: 'Sufficiency',
    category: 'crops',
    definition:
      'How much of a crop nutrient target the soil currently supplies. Below the target the crop is short and yield is capped; above it, extra fertilizer buys little.',
    aliases: ['nutrient sufficiency'],
  },
  {
    id: 'ph-availability',
    term: 'pH availability',
    category: 'crops',
    definition:
      'How readily roots can take up nutrients at the soil pH. Nutrients lock up outside their preferred pH band, so a soil test reads pH alongside the nutrient levels.',
    aliases: ['nutrient availability', 'ph availability'],
  },
  {
    id: 'uptake-shape',
    term: 'Uptake shape',
    category: 'crops',
    definition:
      'The curve describing how demand for a nutrient changes as a crop grows. Early demand is small, peak demand follows growth, and late uptake cannot rescue an earlier shortfall.',
    aliases: ['uptake curve'],
  },
  {
    id: 'hardiness',
    term: 'Hardiness',
    category: 'environment',
    definition:
      'The lowest temperature a crop or variety can survive without injury. A forecast below the hardiness limit triggers frost protection or a replant decision.',
    aliases: ['hardiness zone', 'cold hardiness'],
  },
  {
    id: 'protection-capacity',
    term: 'Protection capacity',
    category: 'environment',
    definition:
      'How much frost protection a field’s equipment can supply on a cold night. It publishes a limit in hours or degrees; beyond it protection does not cover the crop.',
    aliases: ['frost protection capacity'],
  },
  {
    id: 'structural-buffer',
    term: 'Structural buffer',
    category: 'environment',
    definition:
      'The reserve of depth or storage that a field structure keeps before a flood or storm damages the crop or asset. It is consumed by an event and repaired between seasons.',
    aliases: ['flood buffer'],
  },
  {
    id: 'carry-over',
    term: 'Carry-over',
    category: 'information',
    definition:
      'Work or obligations rolled into a new day or year rather than completed. Carry-over rows show the overdue age, the pause allowance and the auto-cancel deadline.',
    aliases: ['carryover'],
  },
  {
    id: 'ttl',
    term: 'Time to live (TTL)',
    category: 'information',
    definition:
      'How long a held item or offer stays valid before it expires. Once the TTL runs out the record is stale and cannot be resumed or sold at the old terms.',
    aliases: ['time to live', 'expiry window'],
  },
  {
    id: 'hold',
    term: 'Hold',
    category: 'information',
    definition:
      'A temporary block that keeps a work order paused, for example while its machine is in repair. A hold can expire or be lifted; it is not the same as cancellation.',
    aliases: ['machine hold', 'work-order hold'],
  },
  {
    id: 'bump',
    term: 'Bump',
    category: 'information',
    definition:
      'An automatic increase in a paused work order’s priority after it stays blocked. Bumps are capped, so a long pause eventually triggers cancellation instead.',
    aliases: ['priority bump', 'overdue bump'],
  },
  {
    id: 'imagery',
    term: 'Imagery',
    category: 'information',
    definition:
      'A remote observation such as satellite or drone coverage. It is a noisy estimate that ages and goes stale, so verify it against a field scout before acting.',
    aliases: ['remote sensing', 'satellite imagery'],
  },
  {
    id: 'absolute-error',
    term: 'Absolute error',
    category: 'information',
    definition:
      'The size of a reading’s expected error, ignoring sign. A band of ±8 means the true value could be that far either side, so small differences inside the band are not real signals.',
    aliases: ['error band', 'abs error'],
  },
  {
    id: 'cache',
    term: 'Cache',
    category: 'information',
    definition:
      'A stored copy of a computed view so the same result is not rebuilt every call. A cache bump marks that the stored copy was invalidated.',
    aliases: ['cached view'],
  },
  {
    id: 'roll-up',
    term: 'Roll-up',
    category: 'information',
    definition:
      'A summary computed by combining lower-level records, such as field cells summed to a field total. A roll-up is only trustworthy when every input is live.',
    aliases: ['rollup', 'roll up'],
  },
  {
    id: 'knob',
    term: 'Knob',
    category: 'information',
    definition:
      'A model or balance control the player can tune, such as a sensitivity weight. A knob changes how a projection weights inputs, not the underlying rule.',
    aliases: ['tuning knob'],
  },
  {
    id: 'pinned',
    term: 'Pinned',
    category: 'information',
    definition:
      'A value fixed to an earlier version so later changes do not move it. A pinned reading stays comparable across runs; unpin it to follow live data.',
    aliases: ['pin', 'pinned value'],
  },
  {
    id: 'coverage',
    term: 'Coverage',
    category: 'information',
    definition:
      'How much of the farm or a field has a live reading or recorded action. Coverage shows which areas are observed and which are only estimated.',
    aliases: ['coverage row'],
  },
  {
    id: 'reference-year',
    term: 'Reference year',
    category: 'information',
    definition:
      'The baseline year a run is compared against. A drift or difference is always relative to this year, so the comparison is only fair when the reference is named.',
    aliases: ['reference-year baseline'],
  },
  {
    id: 'drift',
    term: 'Drift',
    category: 'information',
    definition:
      'The movement of a measured or projected value away from its reference. A drift check flags when a rerun has moved outside the accepted tolerance.',
    aliases: ['drift check'],
  },
  {
    id: 'floor',
    term: 'Floor',
    category: 'information',
    definition:
      'The lowest value a rule allows a price or rate to reach. A floor stops a penalty from falling below the published minimum rather than continuing to zero.',
    aliases: ['price floor', 'minimum floor'],
  },
  {
    id: 'boolean',
    term: 'Boolean',
    category: 'information',
    definition:
      'A value that is only true or false. A missing boolean is not the same as false, so an unpublished flag is shown as unknown.',
    aliases: ['true or false flag'],
  },
  {
    id: 'calibration-band',
    term: 'Calibration band',
    category: 'information',
    definition:
      'The tolerance range a calibration is accepted against. Results inside the band pass; outside it the calibration is rejected and a deviation review is opened.',
    aliases: ['calibration tolerance'],
  },
  {
    id: 'deviation-review',
    term: 'Deviation review',
    category: 'information',
    definition:
      'A recorded review of a result that fell outside its accepted band. The review explains the gap and whether a waiver or a fix is required.',
    aliases: ['deviation'],
  },
  {
    id: 'registry-claim',
    term: 'Registry claim',
    category: 'information',
    definition:
      'A recorded claim about a product, certification or output identity. A claim is only as strong as its supporting records; an unregistered claim is not accepted.',
    aliases: ['claim record'],
  },
  {
    id: 'source-register',
    term: 'Source register',
    category: 'information',
    definition:
      'The list of catalogs and data sources a run was built from. The register records versions and hashes so a run can be traced to its sources.',
    aliases: ['source registry'],
  },
  {
    id: 'provisional',
    term: 'Provisional',
    category: 'information',
    definition:
      'A value or rule that is published as a working estimate and may change. A provisional band is not a settled guarantee until a calibrated release confirms it.',
    aliases: ['provisionally', 'provisional band'],
  },
  {
    id: 'bundle-hash',
    term: 'Bundle hash',
    category: 'information',
    definition:
      'A digest of the full catalog or data bundle a run used. Two runs with different bundle hashes are not comparable even if their seed matches.',
    aliases: ['catalog bundle hash'],
  },
  {
    id: 'written',
    term: 'Written',
    category: 'information',
    definition:
      'A record that has been saved to the run store. Written data survives a reload; a value shown in memory only may not have been written yet.',
    aliases: ['written record'],
  },
  {
    id: 'published',
    term: 'Published',
    category: 'information',
    definition:
      'A field the engine exposes in its observation or result. Only published values can gate a decision; the desk never invents one that is absent.',
    aliases: ['publishes', 'publication'],
  },
  {
    id: 'driver-rules',
    term: 'Driver rules',
    category: 'machines',
    definition:
      'The limits a delivery driver and truck must respect, such as axle loads and hours. Those rules cap a load before the ticket is written.',
    aliases: ['haul rules'],
  },
  {
    id: 'axle-limit',
    term: 'Axle limit',
    category: 'machines',
    definition:
      'The maximum weight one axle may carry on a road. Exceeding it, or a frost-reduced limit, blocks the load until it is split or the road reopens.',
    aliases: ['axle weight', 'axle load'],
  },
  {
    id: 'booking-fee',
    term: 'Booking fee',
    category: 'market',
    definition:
      'The upfront charge to reserve a service such as a hive or a contractor visit. The fee is posted whether or not the booking is later used.',
    aliases: ['reservation fee'],
  },
  {
    id: 'hive-reservation',
    term: 'Hive reservation',
    category: 'market',
    definition:
      'A paid hold on a pollination hive for a window. The reservation secures capacity; the grower still has to confirm the placement when the window arrives.',
    aliases: ['hive booking'],
  },
  {
    id: 'pollination-contract',
    term: 'Pollination contract',
    category: 'market',
    definition:
      'An agreement placing hives on a crop for a fee or share. It names the window, hive count and payment; poor timing or low bloom reduces its value.',
    aliases: ['pollination agreement'],
  },
  {
    id: 'arbitration',
    term: 'Arbitration',
    category: 'market',
    definition:
      'A neutral process for resolving a disagreement over a contract. It can award a partial outcome, but it costs time and standing compared with settling directly.',
    aliases: ['arbitrated'],
  },
  {
    id: 'preemption',
    term: 'Preemption',
    category: 'market',
    definition:
      'When a higher-priority claim takes a shared slot or capacity ahead of another. A preempted booking is bumped, not cancelled, and can be rebooked.',
    aliases: ['preempt', 'preempted'],
  },
  {
    id: 'shared-capacity',
    term: 'Shared capacity',
    category: 'market',
    definition:
      'A resource limit that the farm and other owners draw from the same pool, such as an elevator window or contractor crew. One owner’s use reduces what remains for everyone.',
    aliases: ['shared pool'],
  },
  {
    id: 'counterquote',
    term: 'Counterquote',
    category: 'market',
    definition:
      'A reply price to the offer on the table. A counterquote resets the negotiation; walk away and the original offer may expire.',
    aliases: ['counter-offer', 'counter quote'],
  },
  {
    id: 'notice',
    term: 'Notice',
    category: 'market',
    definition:
      'A formal message such as a default or cure notice. A notice carries a deadline; ignoring it can trigger enforcement or forfeiture.',
    aliases: ['formal notice'],
  },
  {
    id: 'walk-away',
    term: 'Walk away',
    category: 'market',
    definition:
      'Declining the current terms instead of accepting or countering. Walking away protects standing and cash but ends this negotiation path.',
    aliases: ['walkaway', 'walk away from the table'],
  },
  {
    id: 'arena',
    term: 'Arena',
    category: 'market',
    definition:
      'The shared market where the farm and scripted competitors compete for capacity and sales. Arena figures compare the farm against those competitors.',
    aliases: ['competitor arena'],
  },
  {
    id: 'relative-rank',
    term: 'Relative rank',
    category: 'market',
    definition:
      'The farm’s position among competitors by NAV. The rank shows relative standing, not the farm’s absolute score.',
    aliases: ['relative ranking', 'relative NAV rank'],
  },
  {
    id: 'scripted-competitor',
    term: 'Scripted competitor',
    category: 'market',
    definition:
      'A deterministic rival farm in the arena. It follows a fixed behaviour and seed, so the same scenario produces the same competition.',
    aliases: ['npc competitor', 'competitor farm'],
  },
  {
    id: 'confidence-interval',
    term: 'Confidence interval',
    category: 'information',
    definition:
      'The range a value is likely to fall inside at a stated confidence. A narrow interval means a sharp reading; a wide one means act with caution.',
    aliases: ['confidence band'],
  },
  {
    id: 'fidelity',
    term: 'Fidelity',
    category: 'information',
    definition:
      'How closely an observation matches the truth it represents. Higher fidelity shrinks the error band; fidelity decays as information ages.',
    aliases: ['fidelity score'],
  },
  {
    id: 'value-of-information',
    term: 'Value of information',
    category: 'information',
    definition:
      'Whether learning a fact is worth its cost. High-value information can change a decision; low-value information only confirms what you already know.',
    aliases: ['VOI', 'information value'],
  },
  {
    id: 'buffer-ph',
    term: 'Buffer pH',
    category: 'crops',
    definition:
      'A soil test measurement used to estimate the lime needed to reach the target pH. It is a different reading from the water pH and from the active pH band.',
    aliases: ['buffer ph'],
  },
  {
    id: 'cec',
    term: 'Cation exchange capacity (CEC)',
    category: 'crops',
    definition:
      'How many nutrient cations the soil can hold against leaching. Higher CEC holds more nutrients and buffers pH changes better.',
    aliases: ['cation exchange capacity'],
  },
  {
    id: 'rationing',
    term: 'Rationing',
    category: 'animals',
    definition:
      'Deliberately feeding less than full appetite to control cost or body condition. Rationing lowers intake and can slow gain or production.',
    aliases: ['ration mode', 'restricted ration'],
  },
  {
    id: 'germ-test',
    term: 'Germ test',
    category: 'crops',
    definition:
      'A laboratory or tray test of how many seeds sprout. Germination percent is a measurement, not a label; a low result reduces planting value.',
    aliases: ['germination test', 'germination rate'],
  },
  {
    id: 'trait-license',
    term: 'Trait license',
    category: 'crops',
    definition:
      'A paid right to grow a seed trait such as herbicide tolerance. The license restricts saving or reselling seed and adds a per-unit cost.',
    aliases: ['trait licensing', 'technology license'],
  },
  {
    id: 'macro',
    term: 'Macro',
    category: 'animals',
    definition:
      'A major nutrient needed in large amounts, such as nitrogen, phosphorus or potassium, or a main feed macronutrient. Macro needs are met before trace levels matter.',
    aliases: ['macronutrient'],
  },
  {
    id: 'tier',
    term: 'Tier',
    category: 'market',
    definition:
      'A quality or volume step that changes the price or terms. Higher tiers unlock better terms; the quantity and grade decide which tier applies.',
    aliases: ['tier band'],
  },
  {
    id: 'carrying-cost',
    term: 'Carrying cost',
    category: 'money',
    definition:
      'What it costs to keep inventory, borrowing or a rented asset through time. Carrying cost is paid whether or not the asset is sold that season.',
    aliases: ['cost of carry', 'carry cost'],
  },
  {
    id: 'capped-duty',
    term: 'Capped duty',
    category: 'information',
    definition:
      'A delegated task limit that stops a duty from growing past its ceiling. Once capped, further delegation is refused until the cap or the load changes.',
    aliases: ['duty cap'],
  },
  {
    id: 'forecast',
    term: 'Forecast',
    category: 'information',
    definition:
      'A model prediction of a future value such as weather or price. A forecast is an estimate with an error band; only settled data can be booked as cash.',
    aliases: ['forecasted', 'prediction'],
  },
  {
    id: 'lag',
    term: 'Lag',
    category: 'information',
    definition:
      'How long after an event a source reports it. A two-day lag means a reading describes what was true two days ago, not now.',
    aliases: ['reporting lag'],
  },
  {
    id: 'perturbation',
    term: 'Perturbation',
    category: 'information',
    definition:
      'A test variant that rewords, renames, reorders or rescales an interface without changing prices, rules or results. It checks that an agent is not relying on labels.',
    aliases: ['interface perturbation'],
  },
  {
    id: 'patch',
    term: 'Patch',
    category: 'information',
    definition:
      'A recorded change to a memory or notebook entry. The patch keeps the before and after so a correction can be reviewed rather than silently overwritten.',
    aliases: ['memory patch'],
  },
  {
    id: 'archive',
    term: 'Archive',
    category: 'information',
    definition:
      'A stored copy of a finished run kept for comparison or review. An archived run keeps its seed, inputs and checksums.',
    aliases: ['archived run'],
  },
  {
    id: 'scratchpad',
    term: 'Scratchpad',
    category: 'information',
    definition:
      'A private working note for the agent. It is a place to plan, not a record the engine settles or scores.',
    aliases: ['notebook scratchpad'],
  },
  {
    id: 'biogas-digester',
    term: 'Biogas digester',
    category: 'machines',
    definition:
      'A tank that turns manure or organic waste into biogas and digestate. It earns energy or gas value but needs feedstock and upkeep to keep running.',
    aliases: ['digester', 'anaerobic digester'],
  },
  {
    id: 'greenhouse',
    term: 'Greenhouse',
    category: 'environment',
    definition:
      'A protected structure that buffers temperature and extends the growing window. It limits weather damage but still needs climate control and vents.',
    aliases: ['protected cultivation', 'high tunnel'],
  },
  {
    id: 'conservation',
    term: 'Conservation',
    category: 'land',
    definition:
      'A paid or required practice that protects soil, water or habitat, such as a cover crop or buffer. A conservation contract can carry notice periods and clawbacks.',
    aliases: ['conservation practice'],
  },
  {
    id: 'downforce',
    term: 'Downforce',
    category: 'machines',
    definition:
      'The pressure a planter applies to keep a seed row at depth. Too little leaves seed shallow; too much compacts the furrow.',
    aliases: ['row downforce', 'planter downforce'],
  },
  {
    id: 'wfps',
    term: 'Water-filled pore space (WFPS)',
    category: 'crops',
    definition:
      'The share of soil pores filled with water rather than air. High WFPS starves roots of oxygen and slows traffic; low WFPS limits uptake.',
    aliases: ['water-filled pore space'],
  },
  {
    id: 'crusting',
    term: 'Crusting',
    category: 'crops',
    definition:
      'A hard surface layer that forms when wet soil dries. A crust can block seedlings; breaking it lets the stand emerge.',
    aliases: ['soil crust'],
  },
  {
    id: 'zone',
    term: 'Zone',
    category: 'land',
    definition:
      'A named sub-area of a field with its own soil, crop or weather conditions. The zone detail view is the authority behind a zone total.',
    aliases: ['management zone', 'zone strip'],
  },
  {
    id: 'provenance',
    term: 'Provenance',
    category: 'market',
    definition:
      'The recorded origin and trail of a product, record or action. Provenance proves where something came from; it does not by itself prove quality.',
    aliases: ['provenance record'],
  },
  {
    id: 'ppe',
    term: 'Personal protective equipment (PPE)',
    category: 'machines',
    definition:
      'Gloves, respirators and other gear required when handling a hazardous input. Missing PPE can refuse a spray or risk the worker.',
    aliases: ['personal protective equipment'],
  },
  {
    id: 'ramp',
    term: 'Demand ramp',
    category: 'market',
    definition:
      'The gradual run-up to peak demand, often about 14 days. A demand ramp gives advance notice that a window is opening and that labour will be in demand.',
    aliases: ['demand ramp'],
  },
  {
    id: 'cost-per-cut',
    term: 'Cost per cut',
    category: 'money',
    definition:
      'The variable cost of one harvest pass or cut. It helps compare a harvest now against waiting, beyond the gross price.',
    aliases: ['cost per cut'],
  },
  {
    id: 'pathogen-load',
    term: 'Pathogen load',
    category: 'animals',
    definition:
      'The amount of disease-causing organism present in an animal group or field. A high load raises outbreak risk and can lower growth or yield.',
    aliases: ['disease load'],
  },
  {
    id: 'overflow',
    term: 'Overflow',
    category: 'environment',
    definition:
      'Water or waste that exceeds storage capacity and spills. An overflow posts a loss or compliance breach and needs a fix before the next event.',
    aliases: ['spill'],
  },
  {
    id: 'predation',
    term: 'Predation',
    category: 'animals',
    definition:
      'Loss of livestock or crops to wildlife. Guarding, shelter and fencing reduce it; each loss is recorded in the herd or field record.',
    aliases: ['predator loss'],
  },
  {
    id: 'donation',
    term: 'Donation',
    category: 'market',
    definition:
      'Giving a product or cash away at cost or less. A donation can build community standing, but it is not a sale and gives no market price.',
    aliases: ['donate'],
  },
  {
    id: 'neutralised',
    term: 'Neutralised',
    category: 'money',
    definition:
      'A value that is deliberately offset so it does not change the score or NAV. A neutralised donation cannot be booked as a free gain.',
    aliases: ['neutralized'],
  },
  {
    id: 'split',
    term: 'Split',
    category: 'animals',
    definition:
      'Dividing an animal group or a batch into separate parts, such as a hive split. A split starts a new record with its own health and production.',
    aliases: ['split record'],
  },
  {
    id: 'high-water-mark',
    term: 'High-water mark',
    category: 'information',
    definition:
      'The highest sequence an id allocator has ever issued. Remembering the high-water mark stops a removed record’s id from being reused.',
    aliases: ['id high-water mark', 'high water mark'],
  },
  {
    id: 'recovery-window',
    term: 'Recovery window',
    category: 'environment',
    definition:
      'The period after a disturbance in which conditions return to normal. A recovery window is an estimate; acting before it ends risks another loss.',
    aliases: ['recovery period'],
  },
  {
    id: 'nan',
    term: 'Not a number (NaN)',
    category: 'information',
    definition:
      'A value that is not a valid number, usually from an empty or impossible calculation. The engine refuses NaN rather than treating it as zero.',
    aliases: ['not a number'],
  },
  {
    id: 'safe-integer',
    term: 'Safe integer',
    category: 'information',
    definition:
      'A whole number small enough to be represented exactly. Cents and counts must stay safe integers; an unsafe value is rejected instead of rounded silently.',
    aliases: ['safe integer'],
  },
  {
    id: 'inspection-period',
    term: 'Inspection period',
    category: 'land',
    definition:
      'The interval a water right or facility must be inspected within, usually 90 or 120 days. Missing the deadline makes the next inspection overdue.',
    aliases: ['inspection clock'],
  },
  {
    id: 'horsepower',
    term: 'Horsepower (hp)',
    category: 'machines',
    definition:
      'The power a machine can deliver to an implement. A bigger job can need more horsepower than a small tractor has, regardless of its condition.',
    aliases: ['hp'],
  },
  {
    id: 'auction',
    term: 'Auction',
    category: 'machines',
    definition:
      'A sale where the machine goes to the highest bid. Commission, transport and the hammer price all matter; the headline bid is not the net.',
    aliases: ['machine auction'],
  },
  {
    id: 'biodiversity',
    term: 'Biodiversity',
    category: 'environment',
    definition:
      'The variety of living things on the farm, such as pollinators and beneficial insects. Habitat and mixed plantings support it and reduce pest pressure.',
    aliases: ['habitat', 'biodiversity objective'],
  },
  {
    id: 'notice-window',
    term: 'Notice window',
    category: 'information',
    definition:
      'The period after a notice arrives before it acts. Acting inside the window can cure a problem; missing it triggers the consequence.',
    aliases: ['notice period'],
  },
  {
    id: 'receivable',
    term: 'Receivable',
    category: 'money',
    definition:
      'Money owed to the farm that has not been paid yet. A receivable counts toward NAV but is not cash until it settles.',
    aliases: ['accounts receivable'],
  },
  {
    id: 'double-recovery',
    term: 'Double recovery',
    category: 'land',
    definition:
      'A restriction on claiming the same loss or benefit twice. A pasture that already earned a payment may not also count the same gain.',
    aliases: ['double recovery'],
  },
  {
    id: 'cost-share',
    term: 'Cost share',
    category: 'money',
    definition:
      'A program paying part of a practice’s cost. The farm still funds its share, and the payment arrives only after approval.',
    aliases: ['cost sharing'],
  },
  {
    id: 'preapproval',
    term: 'Preapproval',
    category: 'money',
    definition:
      'Written permission to start a cost-shared practice before buying it. Work started without preapproval may not be eligible for reimbursement.',
    aliases: ['EQIP preapproval'],
  },
  {
    id: 'low-nitrogen',
    term: 'Low nitrogen target',
    category: 'crops',
    definition:
      'A deliberately low nitrogen recommendation for a light feeder or a field with high residual N. A small number can be the correct answer, not a missing input.',
    aliases: ['low N'],
  },
  {
    id: 'protein-band',
    term: 'Protein band',
    category: 'crops',
    definition:
      'The range of protein a crop reaches under its growing conditions and variety. Compare it with the source or plan spec before selling on protein.',
    aliases: ['protein specification'],
  },
  {
    id: 'persistence',
    term: 'Persistence',
    category: 'information',
    definition:
      'Whether a state change is actually saved to the run store. A value shown as persisted survives a reload; an unsaved change does not.',
    aliases: ['persisted', 'unsaved'],
  },
  {
    id: 'photoperiod',
    term: 'Photoperiod',
    category: 'crops',
    definition:
      'The length of daylight a crop receives each day. Day length triggers flowering or dormancy, so a short day can stall a long-day crop.',
    aliases: ['day length'],
  },
  {
    id: 'base-temperature',
    term: 'Base temperature',
    category: 'crops',
    definition:
      'The temperature below which a crop accumulates no growing degree days. Growth starts only when the day is warmer than this base.',
    aliases: ['base temp', 'cardinal base temperature'],
  },
  {
    id: 'upper-cutoff',
    term: 'Upper cutoff',
    category: 'crops',
    definition:
      'The temperature above which extra heat stops adding growth. Hot days above the cutoff do not speed the crop to maturity.',
    aliases: ['upper temperature cutoff'],
  },
  {
    id: 'solar-radiation',
    term: 'Solar radiation',
    category: 'environment',
    definition:
      'The energy sunlight delivers to the crop each day. More radiation supports growth and drying; clouds and short days reduce it.',
    aliases: ['solar', 'insolation'],
  },
  {
    id: 'heat-band',
    term: 'Heat band',
    category: 'animals',
    definition:
      'A range of heat-load values that changes welfare or production. Crossing into the next band raises health risk and can cut output.',
    aliases: ['heat load band'],
  },
  {
    id: 'strain-hazard',
    term: 'Strain hazard',
    category: 'animals',
    definition:
      'The chance of heat or workload strain in a crew or herd. Higher hazard levels force rest, slower work or extra care.',
    aliases: ['strain risk'],
  },
  {
    id: 'consultation',
    term: 'Consultation',
    category: 'information',
    definition:
      'A paid or booked session with a specialist. The consultation costs owner time and money and returns advice bounded by its scope.',
    aliases: ['consult'],
  },
  {
    id: 'specialist',
    term: 'Specialist',
    category: 'information',
    definition:
      'An outside expert such as a vet or agronomist. A specialist can answer within their scope but cannot override a rule or invent a value.',
    aliases: ['specialist visit'],
  },
  {
    id: 'cap',
    term: 'Cap',
    category: 'information',
    definition:
      'A hard upper limit on a quantity, price or count. A cap cannot be exceeded regardless of demand; once hit, further use is refused.',
    aliases: ['ceiling'],
  },
  {
    id: 'scope',
    term: 'Scope',
    category: 'information',
    definition:
      'The subject area a tool, specialist or rule covers. A request outside scope is refused rather than stretched to fit.',
    aliases: ['scope of practice'],
  },
  {
    id: 'waste-duty',
    term: 'Waste duty',
    category: 'environment',
    definition:
      'The handling obligation for manure, deadstock or runoff under a program. A duty names what must be collected, recorded and disposed of.',
    aliases: ['waste handling duty'],
  },
  {
    id: 'rider',
    term: 'Rider',
    category: 'information',
    definition:
      'An added condition attached to a contract or coverage. A rider can widen or restrict what is covered, so read it with the main term.',
    aliases: ['contract rider'],
  },
  {
    id: 'notice-to-comply',
    term: 'Notice to comply',
    category: 'information',
    definition:
      'A formal demand to fix a breach by a date. Ignoring it can escalate to fines or permit action; complying in time cures it.',
    aliases: ['compliance notice'],
  },
  {
    id: 'lactation-curve',
    term: 'Lactation curve',
    category: 'animals',
    definition:
      'How milk production rises after calving and then falls over the lactation. The curve is a projection; a dry-off ends it before the next calving.',
    aliases: ['lactation'],
  },
  {
    id: 'days-in-milk',
    term: 'Days in milk',
    category: 'animals',
    definition:
      'The days since a cow calved, within the current lactation. Production and feed needs change with days in milk.',
    aliases: ['DIM'],
  },
  {
    id: 'dry-off',
    term: 'Dry off',
    category: 'animals',
    definition:
      'Ending a cow’s lactation before the next calving so the udder can recover. Milking stops and production falls to zero until calving.',
    aliases: ['drying off', 'dry period'],
  },
  {
    id: 'rest-day',
    term: 'Rest day',
    category: 'information',
    definition:
      'A scheduled day off that recovers crew fatigue. Working through a rest day raises fatigue and the risk of errors.',
    aliases: ['recovery day'],
  },
  {
    id: 'establishment-bonus',
    term: 'Establishment bonus',
    category: 'crops',
    definition:
      'A capped payment or credit for successfully establishing a planting. It is settled only when the stand is established, not at planting.',
    aliases: ['establishment credit'],
  },
  {
    id: 'identity-preservation',
    term: 'Identity preservation',
    category: 'market',
    definition:
      'Keeping a crop or lot separate from others through handling and storage. That separation supports a specific trait or origin claim at sale.',
    aliases: ['identity preserved', 'IP'],
  },
  {
    id: 'food-hub',
    term: 'Food hub',
    category: 'market',
    definition:
      'A buyer or aggregator that collects from several farms and sells onward. A food hub often carries volume or certification requirements.',
    aliases: ['food hub buyer'],
  },
  {
    id: 'csa',
    term: 'Community supported agriculture (CSA)',
    category: 'market',
    definition:
      'A buyer arrangement where members pay in advance for a share of the harvest. Deliveries are regular and the price is set before the season.',
    aliases: ['community supported agriculture', 'CSA shareholder'],
  },
  {
    id: 'shelf-life',
    term: 'Shelf life',
    category: 'market',
    definition:
      'How long a product stays saleable before it spoils or loses quality. Expiry is published per lot or batch; a past-dated lot cannot settle fresh.',
    aliases: ['shelf life days'],
  },
  {
    id: 'program-year',
    term: 'Program year',
    category: 'money',
    definition:
      'The year a program’s rules and payments follow, which may differ from the crop year. A program year sets the enrolment and payment timing.',
    aliases: ['program year'],
  },
  {
    id: 'cell',
    term: 'Cell',
    category: 'machines',
    definition:
      'A single raster cell of a field grid. A cell carries one value for each layer, and the grid total is the sum of its cells.',
    aliases: ['grid cell'],
  },
  {
    id: 'cell-cap',
    term: 'Cell cap',
    category: 'machines',
    definition:
      'The maximum number of cells a coverage mask may touch. A work order that would exceed the cap is refused or limited.',
    aliases: ['coverage cell cap'],
  },
  {
    id: 'grid',
    term: 'Grid',
    category: 'machines',
    definition:
      'The spatial grid that holds field data. Each cell of the grid holds layer values, so a coverage shape is bounded by the grid.',
    aliases: ['spatial grid'],
  },
  {
    id: 'carcass-yield',
    term: 'Carcass yield',
    category: 'animals',
    definition:
      'The dressed weight of meat as a share of live weight. Breed, feed and condition move the yield, so the payout differs from live value.',
    aliases: ['dressing percentage', 'dressing yield'],
  },
  {
    id: 'critical-load',
    term: 'Critical load',
    category: 'money',
    definition:
      'The debt or cost level at which an operation can no longer cover its obligations. Crossing it raises default risk and can trigger enforcement.',
    aliases: ['critical liability'],
  },
  {
    id: 'off-type',
    term: 'Off-type',
    category: 'crops',
    definition:
      'A plant that does not match the planted variety. Off-types can lower purity or grade; identity-preserved lots are tested to limit them.',
    aliases: ['off type', 'rouge'],
  },
  {
    id: 'oilseed',
    term: 'Oilseed',
    category: 'crops',
    definition:
      'A crop grown for its oil, such as canola or sunflower. Oil content and test weight decide the crush value, not just tonnage.',
    aliases: ['oil seed'],
  },
  {
    id: 'rotation-penalty',
    term: 'Rotation penalty',
    category: 'crops',
    definition:
      'The yield or quality loss from growing the same crop too often on a field. Rotating to a different family or a break crop avoids it.',
    aliases: ['continuous crop penalty'],
  },
  {
    id: 'crp',
    term: 'Conservation Reserve Program (CRP)',
    category: 'land',
    definition:
      'A program that pays to keep sensitive land out of production in grass or trees. Enrolment lasts a set term and has a permanence or clawback rule.',
    aliases: ['conservation reserve program', 'CRP contract'],
  },
  {
    id: 'verified',
    term: 'Verified',
    category: 'information',
    definition:
      'A record or claim checked against its source or evidence. A verified value can settle; an unverified claim cannot.',
    aliases: ['verification'],
  },
  {
    id: 'trust-range',
    term: 'Trust range',
    category: 'information',
    definition:
      'The published range in which a reading is trusted to fall. It is a range, not a guaranteed bound; readings outside it are treated as uncertain.',
    aliases: ['trust band'],
  },
  {
    id: 'guaranteed-bound',
    term: 'Guaranteed bound',
    category: 'information',
    definition:
      'A hard limit or payout the contract promises, unlike a trust range. A guaranteed bound must hold even when conditions are worse than expected.',
    aliases: ['guarantee bound'],
  },
  {
    id: 'field-capacity',
    term: 'Field capacity',
    category: 'crops',
    definition:
      'How much water soil holds after draining freely. Water above field capacity drains away; water below it is what roots can draw on.',
    aliases: ['field capacity moisture'],
  },
  {
    id: 'wilting-point',
    term: 'Wilting point',
    category: 'crops',
    definition:
      'The soil moisture below which a crop can no longer pull enough water and wilts. Irrigating below it restores the deficit; letting it persist loses yield.',
    aliases: ['permanent wilting point'],
  },
  {
    id: 'infiltration',
    term: 'Infiltration',
    category: 'crops',
    definition:
      'How fast water enters the soil surface. Low infiltration lets rain run off and erode instead of refilling the root zone.',
    aliases: ['infiltration rate'],
  },
  {
    id: 'conductivity',
    term: 'Conductivity',
    category: 'crops',
    definition:
      'How readily water moves through the soil, or the salt load of water or soil. In soil, high conductivity drains fast and holds less water.',
    aliases: ['hydraulic conductivity', 'electrical conductivity'],
  },
  {
    id: 'texture',
    term: 'Soil texture',
    category: 'crops',
    definition:
      'The mix of sand, silt and clay in a soil. Texture sets how it holds water, drains and works, and it changes slowly.',
    aliases: ['soil texture'],
  },
  {
    id: 'evapotranspiration',
    term: 'Evapotranspiration (ET)',
    category: 'crops',
    definition:
      'The water a crop loses through evaporation from soil and transpiration from leaves. ET is the main daily water demand an irrigation plan matches.',
    aliases: ['ET', 'evapotranspiration rate'],
  },
  {
    id: 'ky',
    term: 'Yield response factor (Ky)',
    category: 'crops',
    definition:
      'How much yield a crop loses per unit of water stress. A higher Ky means the crop is more sensitive to a shortfall.',
    aliases: ['Ky factor', 'yield response factor'],
  },
  {
    id: 'water-stress',
    term: 'Water stress',
    category: 'crops',
    definition:
      'A crop lacking enough water for full growth. Mild stress may only trim yield; severe stress stalls growth and can kill the stand.',
    aliases: ['drought stress'],
  },
  {
    id: 'dry-spell',
    term: 'Dry spell',
    category: 'environment',
    definition:
      'A run of days with little or no rain. A dry spell raises irrigation demand and the risk of crusting or stalled emergence.',
    aliases: ['dry spell', 'dry-down spell'],
  },
  {
    id: 'anthesis',
    term: 'Anthesis',
    category: 'crops',
    definition:
      'The flowering stage when pollen is released. Heat or drought at anthesis lowers grain set, so the timing of the stress matters.',
    aliases: ['flowering stage'],
  },
  {
    id: 'grain-set',
    term: 'Grain set',
    category: 'crops',
    definition:
      'How many kernels or seeds actually develop after flowering. Poor grain set leaves fewer fillable grains no matter how good the later weather.',
    aliases: ['grain fill set'],
  },
  {
    id: 'shatter',
    term: 'Shatter',
    category: 'crops',
    definition:
      'Seed dropping from a mature crop before or during harvest. A dry crop left standing loses yield to shatter each day.',
    aliases: ['pod shatter', 'seed shatter'],
  },
  {
    id: 'flowering-heat',
    term: 'Flowering heat',
    category: 'crops',
    definition:
      'High temperatures during flowering that reduce pollen viability and seed set. The threshold is crop-specific and matters more than average heat.',
    aliases: ['heat at flowering'],
  },
  {
    id: 'frost-pocket',
    term: 'Frost pocket',
    category: 'environment',
    definition:
      'A low spot where cold air pools on a calm night. A frost pocket can freeze while the rest of the field stays above the threshold.',
    aliases: ['cold air pocket'],
  },
  {
    id: 'elevation',
    term: 'Elevation',
    category: 'environment',
    definition:
      'The height of a field or point above a reference. Elevation changes temperature and drainage; a lower pocket is colder and wetter.',
    aliases: ['field elevation'],
  },
  {
    id: 'hail',
    term: 'Hail',
    category: 'environment',
    definition:
      'Frozen precipitation that damages leaves, pods and fruit. Hail loss is recorded as a weather event, and the damage cannot be recovered.',
    aliases: ['hailstorm', 'hail damage'],
  },
  {
    id: 'drydown',
    term: 'Drydown',
    category: 'crops',
    definition:
      'The natural loss of grain moisture after maturity. Drydown is a projected rate; a wet forecast slows it and raises harvest risk.',
    aliases: ['field drydown'],
  },
  {
    id: 'compaction',
    term: 'Compaction',
    category: 'crops',
    definition:
      'Pressed soil that loses pore space, so roots and water struggle to move. Wet traffic and heavy tillage cause it; deep ripping can relieve it.',
    aliases: ['soil compaction'],
  },
  {
    id: 'separability',
    term: 'Separability',
    category: 'information',
    definition:
      'Whether two accounts or results can actually be told apart by their evidence. Weak evidence makes a claimed difference non-separable.',
    aliases: ['separability check'],
  },
  {
    id: 'confidence',
    term: 'Confidence',
    category: 'information',
    definition:
      'How strongly the evidence supports a reading or claim. Low confidence means the result is close to noise and should not be over-read.',
    aliases: ['confidence level'],
  },
  {
    id: 'save-cursor',
    term: 'Save cursor',
    category: 'information',
    definition:
      'The last saved position of a run log. A save cursor that reads unavailable means nothing has been committed yet, not zero commits.',
    aliases: ['commit cursor'],
  },
  {
    id: 'millimetre',
    term: 'Millimetre (mm)',
    category: 'environment',
    definition:
      'A depth of water: one millimetre over one acre is about 10 m³ (roughly 2,700 US gallons). Irrigation depth and rainfall are both reported in mm.',
    aliases: ['mm'],
  },
  {
    id: 'curtailment',
    term: 'Curtailment',
    category: 'land',
    definition:
      'A regulator-imposed cut to how much a water right may be used this season, expressed as a percentage. Curtailed rights can still be used up to the remaining share.',
  },
  {
    id: 'vri',
    term: 'Variable-rate irrigation (VRI)',
    category: 'land',
    definition:
      'Applying different water depths to different zones of one field instead of one uniform pass, matching soil and stage differences.',
    aliases: ['variable-rate irrigation'],
  },
  {
    id: 'controlled-drainage',
    term: 'Controlled drainage',
    category: 'land',
    definition:
      'Closing or opening a tile outlet to hold back water in the field. Holding water raises the water table but does not fix compaction already in the soil.',
  },
  {
    id: 'guild',
    term: 'Guild',
    category: 'crops',
    definition:
      'A group of beneficial insects that attack the same pest in different ways (for example parasitic wasps and predatory mites). One guild does not replace another.',
  },
  {
    id: 'suppression',
    term: 'Suppression',
    category: 'crops',
    definition:
      'A measured reduction in pest pressure from a beneficial release. Suppression lasts while the released population persists, then fades.',
  },
  {
    id: 'bearing-age',
    term: 'Bearing age',
    category: 'crops',
    definition:
      'The age at which a perennial block first carries a commercial crop. Years before that are establishment, not production.',
  },
  {
    id: 'bloom-overlap',
    term: 'Bloom overlap',
    category: 'crops',
    definition:
      'The days when flowering of the crop and the activity of its pollinators coincide. A spray during bloom can poison foragers.',
  },
  {
    id: 'spray-breach',
    term: 'Spray breach',
    category: 'crops',
    definition:
      'A pass that breaks a spray rule, such as a buffer, a pre-harvest interval or a wind cap. The breach is recorded and can trigger a citation.',
  },
  {
    id: 'relative-humidity',
    term: 'Relative humidity',
    category: 'environment',
    definition:
      'How full of moisture the air is as a percentage of its capacity at that temperature. Wet, humid air slows drying and raises mould risk.',
    aliases: ['rh'],
  },
  {
    id: 'degree-hours',
    term: 'Degree-hours',
    category: 'environment',
    definition:
      'Accumulated hours above a base temperature, used for insects and heat thresholds the same way degree-days are used for crops.',
  },
  {
    id: 'mould',
    term: 'Mould',
    category: 'environment',
    definition:
      'Fungal growth on damp stored grain (mould toxins such as DON). Warm, wet grain is the risk; drying and aeration are the fix.',
    aliases: ['mold', 'mould toxins'],
  },
  {
    id: 'orchard',
    term: 'Orchard',
    category: 'crops',
    definition:
      'A perennial tree-fruit planting such as apples or peaches. An orchard bears after its bearing age, needs winter chill, and carries a crop load each year.',
    aliases: ['fruit block', 'tree fruit'],
  },
  {
    id: 'chill-hours',
    term: 'Chill hours',
    category: 'crops',
    definition:
      'The cumulative cold hours a perennial block needs to break dormancy. A block short of its chill requirement can flower unevenly or bear poorly.',
    aliases: ['chilling hours', 'chill requirement'],
  },
  {
    id: 'crop-load-target',
    term: 'Crop load target',
    category: 'crops',
    definition:
      'The share of fruit a block should carry for good size and return bloom. The thin decision is scored against this published target.',
    aliases: ['target crop load'],
  },
  {
    id: 'credit',
    term: 'Nutrient credit',
    category: 'crops',
    definition:
      'Nitrogen a previous crop or cover supplies to the next crop. A credit lowers the recommended fertilizer rate; ignoring it over-fertilizes.',
    aliases: ['nitrogen credit'],
  },
  {
    id: 'immobilization',
    term: 'Immobilization',
    category: 'crops',
    definition:
      'Nitrogen tied up by soil microbes as they break down carbon-rich residue. Immobilization can starve a young crop until the residue decays.',
    aliases: ['nitrogen immobilization'],
  },
  {
    id: 'denitrification',
    term: 'Denitrification',
    category: 'crops',
    definition:
      'Nitrogen lost to the air as gas from waterlogged soil. Heavy rain and wet fields drive the loss, which is why drainage and timing matter.',
    aliases: ['nitrogen loss'],
  },
  {
    id: 'export',
    term: 'Nitrogen export',
    category: 'crops',
    definition:
      'Nitrogen removed from the field in harvested grain, forage or silage. Export is the sink that offsets what remains in the soil.',
    aliases: ['nutrient export', 'nitrogen export'],
  },
  {
    id: 'passive-transfer',
    term: 'Passive transfer',
    category: 'animals',
    definition:
      'How well a newborn absorbs antibodies from colostrum in its first hours. Poor passive transfer raises illness risk; a delayed feed lowers it.',
    aliases: ['colostrum absorption'],
  },
  {
    id: 'residue',
    term: 'Crop residue',
    category: 'crops',
    definition:
      'Plant material left on the field after harvest. Residue protects soil and holds moisture, but it ties up nitrogen and shelters pests.',
    aliases: ['residue cover'],
  },
  {
    id: 'termination',
    term: 'Termination',
    category: 'crops',
    definition:
      'Killing a cover crop or stand deliberately before planting. Termination decides how much residue and nitrogen credit the next crop receives.',
    aliases: ['cover termination'],
  },
  {
    id: 'policy-hash',
    term: 'Policy hash',
    category: 'information',
    definition:
      'A digest of the underwriting or program policy in force. The same hash means the same rules were applied; a changed hash needs review.',
    aliases: ['policy fingerprint'],
  },
  {
    id: 'seed-disclosure',
    term: 'Seed disclosure',
    category: 'information',
    definition:
      'The published identity and traits of a seed lot, such as variety, germination and treatment. A disclosure lets a buyer verify what was planted.',
    aliases: ['seed identity disclosure'],
  },
  {
    id: 'capacity-factor',
    term: 'Capacity factor',
    category: 'machines',
    definition:
      'The share of a generator’s rated output it actually produces over time. Weather and maintenance reduce the factor below one.',
    aliases: ['energy capacity factor'],
  },
  {
    id: 'wind-multiplier',
    term: 'Wind multiplier',
    category: 'machines',
    definition:
      'A scale on wind-turbine output from the site’s wind resource. A higher multiplier means more generation per installed kilowatt.',
    aliases: ['wind resource multiplier'],
  },
  {
    id: 'export-meter',
    term: 'Export meter',
    category: 'machines',
    definition:
      'The meter that records power sent to the grid. Its reading settles export credit; a missing reading is not a zero export.',
    aliases: ['grid export meter'],
  },
  {
    id: 'supplied-claim',
    term: 'Supplied claim',
    category: 'information',
    definition:
      'A value the caller or catalog supplied rather than the engine deriving it. A supplied claim is labelled as such and does not settle by itself.',
    aliases: ['supplied value'],
  },
  {
    id: 'baseline',
    term: 'Baseline',
    category: 'information',
    definition:
      'The reference value a result is compared against, such as the starting state or run baseline. Baseline is not a target; it records what changed.',
    aliases: ['run baseline'],
  },
  {
    id: 'finalhash',
    term: 'Final hash',
    category: 'information',
    definition:
      'The checksum of a finished run’s state. Matching final hashes mean identical end states; they do not by themselves prove the same path.',
    aliases: ['final hash', 'final state hash'],
  },
  {
    id: 'isolation',
    term: 'Isolation',
    category: 'animals',
    definition:
      'Keeping a sick or newly arrived animal apart to stop disease spread. Isolation is a biosecurity control; releasing early can expose the whole group.',
    aliases: ['quarantine'],
  },
  {
    id: 'vintage',
    term: 'Vintage',
    category: 'crops',
    definition:
      'The year a perennial crop or wine lot was harvested. Vintage records how a block performed across seasons.',
    aliases: ['vintage year'],
  },
  {
    id: 'vineyard',
    term: 'Vineyard',
    category: 'crops',
    definition:
      'A perennial grape block. A vineyard bears after its bearing age, needs winter chill and a trellis or training system, and carries an annual crop load.',
    aliases: ['grape block'],
  },
];

export const GLOSSARY_CATEGORIES: readonly GlossaryCategory[] = [
  'crops',
  'animals',
  'money',
  'market',
  'land',
  'machines',
  'environment',
  'information',
];

function haystack(term: GlossaryTerm): string {
  return `${term.term} ${term.aliases?.join(' ') ?? ''} ${term.definition}`.toLowerCase();
}

export function searchGlossary(
  query: string,
  category?: GlossaryCategory,
): GlossaryTerm[] {
  const needle = query.trim().toLowerCase();
  return GLOSSARY.filter(
    (term) =>
      (category === undefined || term.category === category) &&
      (needle === '' || haystack(term).includes(needle)),
  );
}

export function glossaryMatch(text: string): GlossaryTerm | undefined {
  const needle = text.trim().toLowerCase();
  if (needle.length === 0) return undefined;
  return GLOSSARY.find(
    (term) =>
      term.term.toLowerCase() === needle ||
      (term.aliases ?? []).some((alias) => alias.toLowerCase() === needle),
  );
}

/**
 * Whether a term name really appears in the text. Short names ("N", "au")
 * must sit on word boundaries - otherwise "N" matches every sentence and every
 * dialog sprouts a Nitrogen chip.
 */
function mentions(hay: string, name: string): boolean {
  const needle = name.toLowerCase();
  if (needle.length < 2) return false;
  if (needle.length <= 3) {
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(hay);
  }
  return hay.includes(needle);
}

/** Glossary terms mentioned in a hint or description, capped for display. */
export function glossaryTermsIn(text: string, limit = 4): GlossaryTerm[] {
  const hay = text.toLowerCase();
  if (hay.length === 0) return [];
  const found: GlossaryTerm[] = [];
  for (const term of GLOSSARY) {
    if (found.length >= limit) break;
    const names = [term.term, ...(term.aliases ?? [])];
    if (names.some((name) => mentions(hay, name))) found.push(term);
  }
  return found;
}
