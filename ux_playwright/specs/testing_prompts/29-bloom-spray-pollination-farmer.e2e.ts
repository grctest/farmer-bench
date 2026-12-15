import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Bloom-spray pollination farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Apiary desk, Pollination contract card,
 * Bloom window strip, Spray tool with label check, Colony booking card, Honey
 * house storage card, Honey grade chip and the Settlement ticket.
 */
const prompt = loadPrompt('testing_prompts/29-bloom-spray-pollination-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An incompatible bloom spray records a breach and changes the payable fee.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Apiary desk has no bloom window strip or spray label check, so an incompatible bloom spray cannot record a breach',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/breach recorded/i)).toBeVisible();
    await expect(office.getByText(/bloom/i)).toBeVisible();
  });

  test('Only the documented booking fee share is paid before delivery.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no pollination contract card splitting the fee into a paid booking share and a conditional remainder',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/booking share/i)).toBeVisible();
    await expect(office.getByText(/conditional remainder/i)).toBeVisible();
  });

  test('The pollination factor comes from colonies present at bloom, not a contract flag.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the pollination card does not state that its factor is computed from colonies present at bloom',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/pollination factor/i)).toBeVisible();
    await expect(office.getByText(/colonies present/i)).toBeVisible();
  });

  test('Humid storage downgrades the honey grade with a visible reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no honey storage card showing humidity, a grade trend or a downgrade reason',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/too humid|humidity/i)).toBeVisible();
    await expect(office.getByText(/downgrade/i)).toBeVisible();
  });

  test('Settlement is recomputed from breach, delivery and grade state.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement ticket whose payable is recomputed from breach, delivery and grade rows',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/recomputed from breach/i)).toBeVisible();
  });

  test('No raw tool name, product id or JSON appears on the spray sheet, honey card or ticket; products and fields are pickers with human labels.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: none of the spray sheet, honey card or settlement ticket exists, so their pickers and labels cannot be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /product/i }),
    ).toBeVisible();
  });

  test('The spray sheet shows the label-check result and the breach it would record before Spray is enabled; the contract sheet shows the paid share and the conditional remainder.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no spray sheet with a label-check result or a contract sheet with the paid share and remainder',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/label check/i)).toBeVisible();
    await expect(office.getByText(/conditional remainder/i)).toBeVisible();
  });

  test('Fee, share and grade price carry currency and unit labels; the expected fee is marked as an estimate and an unpublished price says "not published".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no fee, share or grade price on the Apiary desk to label, and no expected-fee estimate',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await unitsOnNumbers(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/grade price/i)).toBeVisible();
  });

  test('The spray, bottling and settlement surfaces share one shell, end in a receipt, render at 360 px without overflow and pass axe with no serious or critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the spray, bottling and settlement surfaces do not exist, so they have no shared shell or receipts to measure',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bottling receipt/i)).toBeVisible();
  });

  test("A test names the behaviour: an incompatible bloom spray records a breach and the ticket's payable drops by the documented deduction.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement ticket, so no payable can drop by a documented breach deduction',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/documented deduction/i)).toBeVisible();
  });
});
