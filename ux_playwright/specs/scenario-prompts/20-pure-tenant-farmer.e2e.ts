import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Pure tenant farmer (lease-only, zero owned acres) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk with a "Tenancy" header (leased
 * acres, owned acres = 0, rent due, notice countdown), the lease board, the
 * crop desk for the leased fields, the Finance desk for rent and NAV, and the
 * acres checklist; journal and inbox for rent and notice events.
 *
 * Analysis (Partially supported): the Land desk lists parcels, lease files and
 * obligations, the renewal wizard negotiates rent, and the grazing lease sheet
 * publishes installments and notice days, but there is no tenancy header
 * stating owned acres as zero, no lease board for crop leases, no tenant map,
 * no crop-share settlement sheet, and NAV never separates leased possession
 * from owned equity.
 *
 * Results (prompt_results/agent-readiness-v6/pure-tenant-farmer): partially
 * functional; findings 2 high, 1 medium, 1 low - rent is charged only on days 1
 * and 215 so a mid-season lease can escape installments (T-01), termination
 * stops rent but never releases the parcel or materialized field (T-02), the
 * termination advisory has no settlement tool (T-03), and the crop-share wall
 * amount is gross revenue rather than the landlord share (T-04); F20-01 is
 * re-verified resolved. Verified: the standard opening is already a
 * zero-owned-acre tenant farm, leased land is excluded from NAV with remaining
 * rent as a liability, and notice/renewal/renegotiation machinery is coherent.
 */
const prompt = loadPrompt('scenario-prompts/20-pure-tenant-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A zero-owned-acre run is possible from the opening, and the desk states owned acres as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk already separates leased from owned records, and shows acres.
    await expect(
      office.getByRole('heading', { name: 'Land desk' }),
    ).toBeVisible();
    await expect(office.getByText('Leased / owned')).toBeVisible();
    await expect(office.getByText('Acres')).toBeVisible();
    test.fail(
      true,
      'gap: the opening run owns land - the strip counts leased/owned records rather than acres, so a 640-acre and a 40-acre lease look alike and nothing states owned acres as zero; results stage 1 verifies the standard opening is already lease-only (one catalog leased parcel, no owned parcel) and that NAV skips non-owned parcels, so only the header statement is missing',
    );
    await expect(office.getByText(/owned acres/i)).toBeVisible();
    await expect(office.getByText(/0 ac|nothing owned/i).first()).toBeVisible();
  });

  test('Leased parcels materialize plantable fields with unique ids, and every field shows which lease it belongs to.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Parcel board')).toBeVisible();
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: no lease materializes plantable fields from the desk, and every field or parcel row never shows which lease it belongs to',
    );
    await expect(office.getByText(/materiali[sz]ed fields/i)).toBeVisible();
  });

  test('Rent installments appear on the payable wall with dates and match the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Obligations are listed per lease with the lease rent badge.
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    await expect(office.getByText(/rent$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a crop lease row shows one rent badge and generic obligations - there is no per-installment schedule (amount, date, paid/unpaid) on the payable wall reconciled against the ledger; results stage 4 verifies the two installments on days 1 and 215 with a per-lease/per-year/per-day once key and a shortfall to accounts payable, F20-01 is re-verified resolved (crop_share_settlement is in PAYABLE_SCHEDULED_KINDS), but T-01 lets a lease taken after day 1 owe nothing until day 215 and T-04 posts the gross revenue rather than the landlord share',
    );
    await expect(office.getByText(/matches the ledger/i)).toBeVisible();
    await expect(office.getByText(/installment/i).first()).toBeVisible();
    await expect(office.getByText(/day 215/i).first()).toBeVisible();
  });

  test('A crop-share settlement shows the shared price and both shares before posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: settle_crop_share has no Guided action and there is no settlement sheet - the shared price and both shares are never shown before posting',
    );
    await expect(office.getByText(/shared price/i)).toBeVisible();
    await expect(office.getByText(/landlord share/i)).toBeVisible();
    await expect(office.getByText(/tenant share/i)).toBeVisible();
  });

  test('Notice windows are visible with days remaining, and a missed window is explained with its consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The renewal wizard is real and negotiates rent.
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal')).toBeVisible();
    test.fail(
      true,
      'gap: the renewal wizard shows no notice countdown on its face, and a missed window is never explained with its consequence (auto-renewal, next window, renegotiation); results stage 5 verifies notice day 185, timely notice ending the lease at renewal, a missed notice renewing at the tenant multiplier plus MISSED_NOTICE_RENT_UPLIFT_PCT = 5 with a notice naming request_rent_renegotiation, and public renegotiation tools',
    );
    await expect(office.getByText(/missed notice window/i)).toBeVisible();
    await expect(office.getByText(/185|5%/i).first()).toBeVisible();
  });

  test('Remaining rent is a visible liability in NAV and leased land is never valued as owned.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: remaining rent is not a labelled NAV liability, and leased possession is not distinguished from owned equity anywhere - asset buckets treat any "land" key as owned',
    );
    await expect(office.getByText(/remaining lease obligation/i)).toBeVisible();
    await expect(office.getByText(/possess/i).first()).toBeVisible();
  });

  test('Termination releases fields and parcel consistently, with no orphaned field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: terminate_lease has no preview of the fields it releases and no orphan check - the desk only explains an unknown lease in the journal; results T-02 verifies termination (and the day-185 renewal) marks the agreement terminated but leaves the leased parcel and materialized field in state, so the tenant keeps possession, and T-03 verifies the prepaid-rent/improvement advisory has no tool that settles it; sell_land is the correct release pattern',
    );
    await expect(office.getByText(/orphan/i)).toBeVisible();
    await expect(office.getByText(/released/i).first()).toBeVisible();
  });

  test('An acreage report mismatch is shown field by field with a correction path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Parcel board')).toBeVisible();
    test.fail(
      true,
      'gap: the Programs desk shows a single spot-check record block - there is no per-field filed-versus-planted diff with a correction path; results stage 6 verifies the acreage report is keyed by crop-year/crop/filed acres (idempotent ALREADY_FILED), spot checks compare filed acres with planted acres from standing crops, field history or base acres at a 5% tolerance, and a mismatch publishes FSA_SPOT_CHECK_CODE and can block payment',
    );
    await expect(office.getByText(/field by field/i)).toBeVisible();
    await expect(office.getByText(/5%|spot check/i).first()).toBeVisible();
  });

  test('No raw lease, parcel or tool id appears on the Land desk; ids live only in a disclosure or hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lease files')).toBeVisible();
    test.fail(
      true,
      'gap: the parcel board and lease files print raw ids in monospace as the row label, with no disclosure or hover title hiding them',
    );
    await plainLanguage(page);
    await expect(office.getByText(/hide ids|show ids/i)).toBeVisible();
  });

  test("Every tenancy number (acres, $/acre, % share, $ per installment) is bounded, unit-labelled and prefilled from the parcel's published terms where safe.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The renewal wizard is the nearest guided tenancy form that exists.
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal')).toBeVisible();
    test.fail(
      true,
      'gap: the renewal wizard offers a fixed term set but no bounded acreage, $/acre, % share or per-installment field prefilled from the parcel terms',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
  });

  test('The rent, share and notice forms show remaining rent and cash before -> after next to the choice, and end on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal')).toBeVisible();
    test.fail(
      true,
      'gap: the renewal wizard shows no remaining-rent or cash before/after line beside the choice and no in-dialog receipt with a repeat action',
    );
    await expect(office.getByText(/in-dialog receipt/i)).toBeVisible();
  });

  test('The Land desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lease row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Parcel board')).toBeVisible();
    // The desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no lease-row dialog; Escape closes the Farm office rather than returning focus to the lease row that opened a dialog',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /Guided renewal/ }),
    ).toBeFocused();
  });

  test('A test names the behaviour: a missed notice window renders the renewal card with the new term and next window, not a silent row change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal')).toBeVisible();
    test.fail(
      true,
      'gap: no missed-window state exists - the renewal wizard cannot show the new term and next window because the row never surfaces the miss; the engine does auto-renew with the 5% missed-notice uplift and files a notice naming request_rent_renegotiation, so this is a presentation gap',
    );
    await expect(office.getByText(/next window/i)).toBeVisible();
    await expect(office.getByText(/renewed|5%/i).first()).toBeVisible();
  });
});
