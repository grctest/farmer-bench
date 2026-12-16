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
 *
 * Analysis (Partially supported): an Apiary desk exists with Hives, Bloom,
 * Forage, Pollination and Siting tabs plus a farmstead tile, but pollination is
 * the weakest tab: contracts are a bare record list, there are no offers, no
 * reserved-versus-free colony split, no booking-fee versus full-fee ticket, and
 * no standing history.
 *
 * Results (prompt_results/agent-readiness-v6/pollination-service-apiary-farmer):
 * partially functional; findings 0 critical, 0 high, 0 medium, 1 low - the
 * contract routing, reservation and once-keyed settlement are real, but PS-01
 * lets a calendar-fallback contract reserve colonies without a field to record
 * delivery; F100-01/02 are resolved in current source.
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
    await office.getByRole('tab', { name: 'Pollination', exact: true }).click();
    await expect(office.getByText('Pollination overlap', { exact: true })).toBeVisible();
    await expect(office.getByText('No pollination contract records.')).toBeVisible();
    test.fail(
      true,
      'gap: there is no offers list - the Pollination tab shows overlap rows and id/label contract records only, with no field, fee or "10 living colonies; 6 required" fit line; PS-01 notes a calendar-fallback offer carries no field at all',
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
    await expect(office.getByText(/No hives yet/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no reservation model in the UI - ApiaryHive has no contract link or end date, so a committed hive looks exactly like a free one and honey actions are not visibly blocked; the engine does exclude reserved colonies from the honey pool (activePollinationContractColonyIds) and F100-02 resolved cancel_contract with a once-keyed deposit refund',
    );
    await expect(office.getByText(/reserved until/i)).toBeVisible();
  });

  test('A delivery miss shows the booking-fee outcome and the standing change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no delivery-miss card - the booking-fee fallback and the standing change are engine keys that nothing in the dashboard reads; PS-01 shows a calendar-fallback contract can only settle at the 25% booking-fee share',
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
    await office.getByRole('tab', { name: 'Pollination', exact: true }).click();
    await expect(office.getByText('Pollination overlap', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no apiary settlement ticket - booking-fee engine keys are never read and the generic settlement board covers sale receipts only; F100-01 resolved the rent-out settlement (cash debit / custom_work credit, booking fee, settlementDueDay and fieldId on seams)',
    );
    await expect(office.getByText(/full pollination fee/i)).toBeVisible();
  });

  test('A colony that dies during a contract is surfaced as a contract risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Winter high risk', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: colony deaths are not tied to a contract - the hive simply disappears from needs or shows a standard need chip, with no "contract short" row and no Replace action',
    );
    await expect(office.getByText(/contract risk/i)).toBeVisible();
  });

  test('One field cannot be double-credited for the same bloom.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination', exact: true }).click();
    await expect(office.getByText('No pollination contract records.')).toBeVisible();
    test.fail(
      true,
      'gap: offers are accepted inside the generic manage_bees form, so no surface refuses a second contract on a field already contracted for the same bloom',
    );
    await expect(office.getByText(/already has a contract/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Pollination board; offers, fields and contracts are pickers labelled by crop, bloom window and fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination', exact: true }).click();
    test.fail(
      true,
      'gap: there is no Pollination board, and contract records print raw ids in monospace rather than pickers labelled by crop, bloom window and fee',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/pollination/i).first()).toBeVisible();
  });

  test('Every number (hives, hives per acre, $/hive, bloom days) is bounded, unit-labelled and defaulted where safe; a fee is always marked booking or full.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The header already counts hives.
    await expect(office.getByText(/^Hives: \d+$/)).toBeVisible();
    test.fail(
      true,
      'gap: no accept form publishes bounded hive numbers or a fee marked booking or full - the hive count field is not limited to living unreserved colonies',
    );
    await expect(office.getByText(/\/hive/i)).toBeVisible();
  });

  test('The accept dialog shows the deal - hives reserved, fee, fallback, standing risk - before confirm, and acceptance or settlement ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no accept dialog with hives reserved, fee, fallback and standing risk, and no in-dialog receipt - acceptance is a generic form',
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
      'gap: the accept dialog needs a living colony and an open offer, and a fresh farm has neither; the apiary tablist also lacks arrow/Home/End keys',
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
    await expect(office.getByRole('tablist', { name: 'Apiary sections' })).toBeVisible();
    test.fail(
      true,
      'gap: reserved colonies are not separated from free ones, and a field can take a second contract for the same bloom',
    );
    await expect(office.getByText(/unreserved|colonies free/i)).toBeVisible();
  });
});
