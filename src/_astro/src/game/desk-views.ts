import type { TurnContext } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Desk view types]]
export type DeskViews = NonNullable<TurnContext['desks']>;
export type SalesDeskView = NonNullable<DeskViews['sales']>;
export type SaleableLotView = NonNullable<
  SalesDeskView['saleableLots']
>[number];
export type OutletQuoteView = NonNullable<
  SalesDeskView['outletMatrix']
>[number];
export type OptionContractOfferView = NonNullable<
  NonNullable<DeskViews['catalogues']>['optionsContracts']
>[number];
export type MarketPositionsView = NonNullable<SalesDeskView['marketPositions']>;
export type BuyerStandingView = NonNullable<SalesDeskView['buyerStanding']>;
export type CounterpartyStandingView =
  BuyerStandingView['counterparties'][number];
export type ElevatorView = NonNullable<SalesDeskView['elevator']>;
export type MarketingView = NonNullable<SalesDeskView['marketing']>;
export type ContractTermsView = NonNullable<SalesDeskView['contracts']>;
export type ContractCardView = NonNullable<
  ContractTermsView['contracts']
>[number];
export type ReceivableView = NonNullable<
  ContractTermsView['receivables']
>[number];
export type NegotiationSessionView = NonNullable<
  ContractTermsView['negotiations']
>[number];
export type DeliveryBookingView = NonNullable<
  ContractTermsView['deliveryBookings']
>[number];
export type BuyerDefaultView = NonNullable<
  ContractTermsView['defaults']
>[number];
export type SettlementReceiptBoardView = NonNullable<
  SalesDeskView['settlementReceipts']
>;
export type SettlementReceiptView =
  SettlementReceiptBoardView['receipts'][number];
export type BuyerTermsView = NonNullable<SalesDeskView['buyerTerms']>;
export type CustomHireDeskView = NonNullable<SalesDeskView['customHire']>;
export type CustomHireOfferView = CustomHireDeskView['offers'][number];
export type StorageDeskView = NonNullable<DeskViews['storage']>;
export type ContractorDeskView = NonNullable<DeskViews['contractor']>;
export type ContractorServiceQuoteView = NonNullable<
  NonNullable<ContractorDeskView['quotes']>['spraying']
>;
export type ContractorBookingView = ContractorDeskView['bookings'][number];
export type SpeciesChoresDeskView = NonNullable<DeskViews['speciesChores']>;
export type SpeciesChoreDeskView = SpeciesChoresDeskView['chores'][number];
export type ManureDeskView = NonNullable<DeskViews['manure']>;
export type ManureFacilityDeskView = ManureDeskView['facilities'][number];
export type ManureWindrowDeskView = ManureDeskView['windrows'][number];
export type ManureApplicationDeskView = ManureDeskView['applications'][number];
export type ValueAddedDeskView = NonNullable<DeskViews['valueAdded']>;
export type ProcessingLineDeskView = ValueAddedDeskView['lines'][number];
export type ProcessingBatchDeskView = ValueAddedDeskView['batches'][number];
export type FinishedGoodDeskView = ValueAddedDeskView['finishedLots'][number];
export type ProcessingLineProfileDeskView =
  ValueAddedDeskView['lineCatalog'][number];
export type PostharvestDeskView = NonNullable<DeskViews['postharvest']>;
export type PostharvestLineDeskView = PostharvestDeskView['lines'][number];
export type GradedLotDeskView = PostharvestDeskView['gradedLots'][number];
export type LenderDeskView = NonNullable<DeskViews['lender']>;
export type PledgedLotDeskView = LenderDeskView['pledgedLots'][number];
export type TaxDeskView = NonNullable<DeskViews['tax']>;
export type LabourDeskView = NonNullable<DeskViews['labour']>;
export type InfrastructureDeskView = NonNullable<DeskViews['infrastructure']>;
export type NegotiationDeskView = NonNullable<DeskViews['negotiation']>;
export type LandEnterpriseDeskView = NonNullable<DeskViews['landEnterprise']>;
export type FarmPlanDeskView = NonNullable<DeskViews['farmPlan']>;
export type PastureDeskView = NonNullable<DeskViews['pasture']>;
export type PasturePaddockView = PastureDeskView['paddocks'][number];
export type PastureStockingView = PastureDeskView['stocking'][number];
export type PastureLeaseView = PastureDeskView['leases'][number];
export type SprayerHygieneView = NonNullable<DeskViews['sprayerHygiene']>;
export type SprayerMachineView = SprayerHygieneView['machines'][number];
export type SprayerStorageView = SprayerHygieneView['storage'][number];
export type PollinatorNoticeView = SprayerHygieneView['notices'][number];
export type RinsateRecordView = SprayerHygieneView['rinsate'][number];
export type BoomSpillView = SprayerHygieneView['boomSpills'][number];
export type SeedDeskView = NonNullable<DeskViews['seed']>;
export type SeedLotView = SeedDeskView['lots'][number];

export function manureDesk(
  context: TurnContext | undefined,
): ManureDeskView | undefined {
  return context?.desks?.manure;
}

export function valueAddedDesk(
  context: TurnContext | undefined,
): ValueAddedDeskView | undefined {
  return context?.desks?.valueAdded;
}

export function postharvestDesk(
  context: TurnContext | undefined,
): PostharvestDeskView | undefined {
  return context?.desks?.postharvest;
}

export function salesDesk(
  context: TurnContext | undefined,
): SalesDeskView | undefined {
  return context?.desks?.sales;
}

export function storageDesk(
  context: TurnContext | undefined,
): StorageDeskView | undefined {
  return context?.desks?.storage;
}

export function contractorDesk(
  context: TurnContext | undefined,
): ContractorDeskView | undefined {
  return context?.desks?.contractor;
}

export function lenderDesk(
  context: TurnContext | undefined,
): LenderDeskView | undefined {
  return context?.desks?.lender;
}

export function taxDesk(
  context: TurnContext | undefined,
): TaxDeskView | undefined {
  return context?.desks?.tax;
}

export function labourDesk(
  context: TurnContext | undefined,
): LabourDeskView | undefined {
  return context?.desks?.labour;
}

export function infrastructureDesk(
  context: TurnContext | undefined,
): InfrastructureDeskView | undefined {
  return context?.desks?.infrastructure;
}

export function negotiationDesk(
  context: TurnContext | undefined,
): NegotiationDeskView | undefined {
  return context?.desks?.negotiation;
}

export function landEnterpriseDesk(
  context: TurnContext | undefined,
): LandEnterpriseDeskView | undefined {
  return context?.desks?.landEnterprise;
}

export function farmPlanDesk(
  context: TurnContext | undefined,
): FarmPlanDeskView | undefined {
  return context?.desks?.farmPlan;
}

export function customHireDesk(
  context: TurnContext | undefined,
): CustomHireDeskView | undefined {
  return context?.desks?.sales?.customHire;
}

export function sprayerHygieneDesk(
  context: TurnContext | undefined,
): SprayerHygieneView | undefined {
  return context?.desks?.sprayerHygiene;
}

export function seedDesk(
  context: TurnContext | undefined,
): SeedDeskView | undefined {
  return context?.desks?.seed;
}

export type DisasterDeskView = NonNullable<DeskViews['disaster']>;
export type DisasterEventView = DisasterDeskView['events'][number];
export type DisasterAidKindView = DisasterDeskView['aid'][number];
export type DisasterResponseIncidentView =
  DisasterDeskView['response']['incidents'][number];

export function disasterDesk(
  context: TurnContext | undefined,
): DisasterDeskView | undefined {
  return context?.desks?.disaster;
}
