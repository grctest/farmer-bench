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
      'First milk, rich in antibodies. Newborns need it in the first hours or they fail to thrive.',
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
