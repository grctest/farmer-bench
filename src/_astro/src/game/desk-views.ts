import type { TurnContext } from '@/api/types.ts';

export type DeskViews = NonNullable<TurnContext['desks']>;
export type SalesDeskView = NonNullable<DeskViews['sales']>;
export type SaleableLotView = NonNullable<
  SalesDeskView['saleableLots']
>[number];
export type MarketPositionsView = NonNullable<SalesDeskView['marketPositions']>;
export type BuyerStandingView = NonNullable<SalesDeskView['buyerStanding']>;
export type ElevatorView = NonNullable<SalesDeskView['elevator']>;
export type MarketingView = NonNullable<SalesDeskView['marketing']>;
export type ContractTermsView = NonNullable<SalesDeskView['contracts']>;
export type BuyerTermsView = NonNullable<SalesDeskView['buyerTerms']>;
export type StorageDeskView = NonNullable<DeskViews['storage']>;
export type ContractorDeskView = NonNullable<DeskViews['contractor']>;
export type ContractorServiceQuoteView = NonNullable<
  NonNullable<ContractorDeskView['quotes']>['spraying']
>;
export type ContractorBookingView = ContractorDeskView['bookings'][number];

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
