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
    await expect(office.getByRole('heading', { name: 'Land desk' })).toBeVisible();
    test.fail(
      true,
      'gap: the opening run owns land; there is no zero-owned-acre opening and the desk never states owned acres as zero',
    );
    await expect(office.getByText(/owned acres/i)).toBeVisible();
  });

  test('Leased parcels materialize plantable fields with unique ids, and every field shows which lease it belongs to.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Parcel board')).toBeVisible();
    test.fail(
      true,
      'gap: no lease materializes fields and the field list never shows which lease a field belongs to',
    );
    await expect(office.getByText(/materiali[sz]ed fields/i)).toBeVisible();
  });

  test('Rent installments appear on the payable wall with dates and match the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: lease obligations are listed as dates only; there is no installment schedule on the payable wall reconciled against the ledger',
    );
    await expect(office.getByText(/matches the ledger/i)).toBeVisible();
  });

  test('A crop-share settlement shows the shared price and both shares before posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Parcel board')).toBeVisible();
    test.fail(
      true,
      'gap: no crop-share settlement surface exists, so the shared price and both shares are never shown before posting',
    );
    await expect(office.getByText(/shared price/i)).toBeVisible();
  });

  test('Notice windows are visible with days remaining, and a missed window is explained with its consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided renewal' }).click();
    await expect(office.getByText('Lease renewal')).toBeVisible();
    test.fail(
      true,
      'gap: the renewal wizard shows no notice countdown on its face and no explanation of a missed window and its consequence',
    );
    await expect(office.getByText(/missed notice window/i)).toBeVisible();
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
      'gap: remaining rent is not a labelled NAV liability, and leased possession is not distinguished from owned equity anywhere on the desk',
    );
    await expect(office.getByText(/remaining lease obligation/i)).toBeVisible();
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
      'gap: no termination flow exists to release a field and its parcel together, and no orphan check is shown',
    );
    await expect(office.getByText(/orphan/i)).toBeVisible();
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
      'gap: no acreage report surface exists, so a filed-versus-planted mismatch is never shown field by field with a correction path',
    );
    await expect(office.getByText(/field by field/i)).toBeVisible();
  });

  test('No raw lease, parcel or tool id appears on the Land desk; ids live only in a disclosure or hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the parcel board and lease files print raw ids in monospace with no disclosure or hover title hiding them',
    );
    await plainLanguage(page);
    await expect(office.getByText(/hide ids|show ids/i)).toBeVisible();
  });

  test('Every tenancy number (acres, $/acre, % share, $ per installment) is bounded, unit-labelled and prefilled from the parcel\'s published terms where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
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
    test.fail(
      true,
      'gap: Escape closes the Farm office rather than returning focus to the lease row that opened a dialog',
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
      'gap: no missed-window state exists; the renewal wizard cannot show the new term and next window because the row never surfaces the miss',
    );
    await expect(office.getByText(/next window/i)).toBeVisible();
  });
});
