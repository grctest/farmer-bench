/** Calculates Iowa confinement animal-unit capacity and provisional MMP fee quotes. */
import type {
  AnimalCatalog,
  ManureFacilityDefinition,
} from '../catalog/schemas.ts';
import type { FarmState, ManureFacilityInstanceState } from './state/types.ts';

export const MMP_ANIMAL_UNIT_THRESHOLD = 500;
export const MMP_INITIAL_FILING_FEE_CENTS = 25_000;
export const MMP_ANNUAL_FEE_CENTS_PER_AU = 15;
export const MMP_ANNUAL_FEE_CAP_CENTS = 50_000;

const STARTING_FACILITIES_BY_CONFIG: Readonly<
  Record<string, readonly ManureFacilityInstanceState[]>
> = {
  standard: [
    {
      instanceId: 'MF-START-SWINE',
      facilityId: 'facility_swine_finisher_small',
    },
    { instanceId: 'MF-START-APIARY', facilityId: 'facility_apiary_yard' },
  ],
};

/** Evaluates MMP applicability and fee quotes from fixed design capacity. */
export function manureManagementStatus(
  state: FarmState,
  catalog: AnimalCatalog,
) {
  const configuredFacilities =
    state.m7?.compliance?.manureFacilities ??
    STARTING_FACILITIES_BY_CONFIG[state.configId] ??
    [];
  const facilityCatalog = new Map(
    catalog.manure_facilities.map((facility) => [facility.id, facility]),
  );
  const facilities = configuredFacilities.map((instance) => {
    const definition = facilityCatalog.get(instance.facilityId);
    if (definition === undefined) {
      throw new TypeError(
        `unknown manure facility ${instance.facilityId} on instance ${instance.instanceId}`,
      );
    }
    return manureFacilityCapacity(instance, definition);
  });
  const animalUnitCapacity = facilities.reduce(
    (total, facility) => total + facility.contributingAu,
    0,
  );
  const mmpRequired = animalUnitCapacity > MMP_ANIMAL_UNIT_THRESHOLD;
  const mmpState = state.m7?.compliance?.manureManagementPlan;
  const annualFeeCents = mmpRequired
    ? Math.min(
        MMP_ANNUAL_FEE_CAP_CENTS,
        Math.round(animalUnitCapacity * MMP_ANNUAL_FEE_CENTS_PER_AU),
      )
    : 0;
  const manureApplications =
    state.m7?.compliance?.manureApplicationRecords ?? [];
  const anniversaryMonth = mmpRequired
    ? (mmpState?.anniversaryMonth ?? 1)
    : null;

  return {
    animalUnitCapacity,
    thresholdAu: MMP_ANIMAL_UNIT_THRESHOLD,
    mmpRequired,
    classification: mmpRequired ? 'mmp_required' : 'safo_exempt',
    facilities,
    initialFilingStatus: !mmpRequired
      ? 'not_required'
      : mmpState?.initialFiledAt === undefined
        ? 'required_not_filed'
        : 'filed',
    initialFilingFeeQuoteCents:
      mmpRequired && !(mmpState?.initialFeePaid ?? false)
        ? MMP_INITIAL_FILING_FEE_CENTS
        : 0,
    annualFeeQuoteCents: annualFeeCents,
    anniversaryMonth,
    manureApplicationRecordCount: manureApplications.length,
    annualUpdateEnforcement: 'unconfigured',
    feeCollection: 'not_implemented',
    filingWorkflow: 'not_implemented_mmp_filing',
    constructionPermitReviewRequired: animalUnitCapacity >= 1_000,
    masterMatrixReviewRequired: animalUnitCapacity >= 1_000,
    constructionPermitEnforcement: 'unconfigured',
  };
}

function manureFacilityCapacity(
  instance: ManureFacilityInstanceState,
  definition: ManureFacilityDefinition,
) {
  const potentialAu = definition.design_head_capacity * definition.au_factor;
  return {
    instanceId: instance.instanceId,
    facilityId: definition.id,
    speciesId: definition.species_id,
    stage: definition.stage,
    isCfo: definition.is_cfo,
    designHeadCapacity: definition.design_head_capacity,
    auFactor: definition.au_factor,
    potentialAu,
    contributingAu: definition.is_cfo ? potentialAu : 0,
  };
}
