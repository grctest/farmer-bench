import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Pollination-service apiary (colonies rented out, no honey) - gameplay UX
 * prompt
 *
 * Where it appears (Guided Farm): an Apiary card and a Pollination board on
 * the farmstead map; a Contracts tab with Offers, Active, History and Standing;
 * a bloom strip per field; a colony reservation list; suggestion cards, journal
 * lines and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/100-pollination-service-apiary-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An offer shows field, bloom window, hives required, reserved colonies and the fee before acceptance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Pollination offer card with field, bloom window, required hives, reserved colonies and fee',
    );
    await expect(office.getByText(/bloom window/i)).toBeVisible();
    await expect(office.getByText(/reserved/i)).toBeVisible();
  });

  test('Reserved hives are visibly unavailable for honey or another field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no colony list marks reserved hives with the contract and end date, and no honey action shows them unavailable',
    );
    await expect(office.getByText(/reserved until/i)).toBeVisible();
  });

  test('A delivery miss shows the booking-fee outcome and the standing change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery-miss card showing the booking-fee outcome and the standing change',
    );
    await expect(office.getByText(/booking fee/i)).toBeVisible();
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('The settlement ticket distinguishes the booking fee from the full pollination fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket that separates the booking fee from the full pollination fee.',
    );
    await expect(office.getByText(/full pollination fee/i)).toBeVisible();
  });

  test('A colony that dies during a contract is surfaced as a contract risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: a colony death is not linked to the contract it risks, so no contract-risk card appears',
    );
    await expect(office.getByText(/contract risk/i)).toBeVisible();
  });

  test('One field cannot be double-credited for the same bloom.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no refusal for a second contract on a field already contracted for the same bloom',
    );
    await expect(office.getByText(/already has a contract/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Pollination board; offers, fields and contracts are pickers labelled by crop, bloom window and fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Pollination board, and offers, fields and contracts are not pickers labelled by crop, bloom window and fee',
    );
    await expect(office.getByText(/pollination/i).first()).toBeVisible();
  });

  test('Every number (hives, hives per acre, $/hive, bloom days) is bounded, unit-labelled and defaulted where safe; a fee is always marked booking or full.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no accept form publishes bounded hive numbers or a fee marked booking or full',
    );
    await expect(office.getByText(/\/hive/i)).toBeVisible();
  });

  test('The accept dialog shows the deal - hives reserved, fee, fallback, standing risk - before confirm, and acceptance or settlement ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no accept dialog with hives reserved, fee, fallback and standing risk, and no in-dialog receipt',
    );
    await expect(office.getByText(/fallback/i)).toBeVisible();
  });

  test('With the accept dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the accept dialog needs a living colony and an open offer, and a fresh farm has neither',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /accept/i })).toBeVisible();
  });

  test('A test names the reservation rule: reserved hives cannot be counted toward a second field or a honey harvest, and one field is never double-credited for a bloom.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: reserved colonies are not separated from free ones, and a field can take a second contract for the same bloom',
    );
    await expect(office.getByText(/unreserved|colonies free/i)).toBeVisible();
  });
});
