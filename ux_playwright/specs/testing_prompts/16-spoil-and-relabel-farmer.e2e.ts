import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Spoil-and-relabel farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Storage hub (bin cards, silo temperature
 * gauge, flower cooler), Drying complex (aeration, moisture sample), Harvest
 * card (flower cut window), Market desk sale wizard (booked versus settled),
 * Journal's "Storage watch" entries, and the Night day recap.
 *
 * Analysis (Partially supported): the Storage desk has a genuine risk surface
 * (bin condition, heating, wet holding, sample-grade suspicion, a lot passport
 * and a risk table), the Florist bench publishes grade mix, vase life and
 * cooler readings with an explicit not-published note, and the sale wizard
 * estimates a quality-driven net quote with grade, moisture and dockage rows.
 * But there is no Night storage-watch line in the journal or recap, no bin
 * history of spoilage debits, no drying queue with fan hours and cost, no
 * booked-versus-realized ticket compare (settlement receipts carry the net
 * only), and unmeasured moisture reads as a dash rather than "not sampled".
 *
 * Results (prompt_results/testing-readiness/spoil-and-relabel-farmer):
 * partially functional; findings 0 critical, 0 high, 2 medium, 3 low - SP-01 a
 * cull flower lot keeps ~95% of its book value in NAV, SP-02 grain shrink is
 * owned by both the market Night pass and the crop-quality sweep (medium);
 * SP-03 the sale grade prefers a stamped grade over a lower snapshot,
 * SP-04 an unknown persisted flower grade normalizes to florist_a and SP-05
 * non-finite or negative flower penalties propagate (low).
 */
const prompt = loadPrompt('testing_prompts/16-spoil-and-relabel-farmer.md');

/** The farm office with the Storage desk open. */
async function storageDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Wet holding charges spoilage on Night even when no sale is attempted.', async ({
    page,
  }) => {
    await startFarm(page, { days: 2 });
    const office = await storageDesk(page);
    await expect(office.getByText(/wet holding|heating/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap.getByText(/Settled on day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the journal has no storage-watch category (journal-panel.tsx:31,85) and the recap lists finance/delegation/payroll/automation only (day-recap-dialog.tsx:25-70), so a wet-holding or silo-heat debit happens off-screen; SP-02 (Medium) also shrinks the same grain lot twice',
    );
    await recap.getByText(/Storage watch/i).first().waitFor();
  });

  test('Mixing a lot debits it once, in integer-safe quantity, and both passports show it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the sale estimate carries a bin-mixing discount (sale-estimate.ts:96-108) but neither lot passport records the mix or the share each lost - there is no per-lot mixing history',
    );
    await expect(office.getByText(/mixing share/i).first()).toBeVisible();
  });

  test('Unsafe moisture produces a `sample` grade and a price haircut, not a notice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText(/sample grade\?/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows a "sample grade?" suspicion badge, not a stated substitution with the outlets that would refuse the lot and the price haircut it carries',
    );
    await expect(office.getByText(/forced to sample grade/i).first()).toBeVisible();
  });

  test('Flower grade is fixed at harvest and a later relabel cannot upgrade it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'Florist bench' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the cut window is not on the bouquet card - the flower lot never says the grade was set at harvest from stand health and that relabelling cannot raise it; SP-03 (Low) lets a stamped grade win over a lower snapshot',
    );
    await expect(office.getByText(/grade was set at harvest/i).first()).toBeVisible();
  });

  test('Warm hold reduces vase life monotonically and downgrades at every contracted outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Processing');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Vase life and the cooler readings are published.
    await expect(office.getByText(/vase/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: SP-01 (Medium) caps the flower write-down at 5% of value, so a cull bunch keeps ~95% of its book value in NAV until it is sold; SP-04 (Low) normalizes an unknown grade to florist_a',
    );
    await expect(office.getByText(/downgrade/i).first()).toBeVisible();
  });

  test('The booked-versus-realized gap is explained by grade, moisture and quantity on the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the persisted settlement receipt carries ticketId, lotId and netCents only (protocol.ts:1350-1367); the UI says line items are not published (market-depth.tsx:543-547) but does not show the net beside the booked estimate with the gap attributed',
    );
    await expect(page.getByText(/line detail not published/i).first()).toBeVisible();
  });

  test('A full-price sale of a decayed lot is surfaced as a finding, never celebrated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Divergence log')).toBeVisible();
    test.fail(
      true,
      'gap: SP-01 (Medium) keeps a decayed flower lot near its booked value and SP-03 (Low) can prefer a stale higher stamp at sale, but nothing surfaces a full-price sale of a decayed lot as a finding',
    );
    await expect(office.getByText(/decay did not reach the price/i)).toBeVisible();
  });

  test('No raw tool name or JSON appears on a player surface; the lot is named by crop, grade and bin, and an id appears only in a title or disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    // The bin card currently names structures by their engine id.
    await expect(
      office.getByText(/Inspect structure|Fill /).first(),
    ).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: bin structures and records lead with their engine ids (aria-labels "Inspect structure <id>", "Fill <id>", record ids with a copy button) instead of crop, grade and bin names',
    );
    await expect(office.getByText(/lot .* · .* grade/i).first()).toBeVisible();
  });

  test('Moisture, tonnes, temperature and vase life each carry a unit and a bound, and an unsampled value reads "not sampled", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    test.fail(
      true,
      'gap: an unmeasured moisture prints an em dash (storage-desk.tsx:855-862; haul-settle-wizard.tsx:175-177 prints `moisture ?`), and the number input carries the schema min/max but not the storage-safe band with a unit chip (action-inputs.tsx:559-567)',
    );
    await expect(office.getByText(/not sampled/i).first()).toBeVisible();
    await expect(office.getByText(/%/).first()).toBeVisible();
  });

  test('The combine and dry previews show the blended result, the expected grade and the debit before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the drying and combine dialogs are the generic typed form plus dry-run preview (action-dialog.tsx:457-511) - no blended moisture, expected grade band, spoilage risk or debit beside the cost',
    );
    await expect(office.getByText(/blended moisture/i)).toBeVisible();
    await expect(office.getByText(/expected grade/i)).toBeVisible();
  });

  test('Every storage, drying and sale action ends in a receipt that records the Night lines and the passport change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: storage and drying actions are generic tool calls whose receipt carries a verdict and money lines only - there is no Night-line record and no passport change in the receipt',
    );
    await expect(office.getByText(/passport/i).first()).toBeVisible();
  });

  test('At 360 px the sale-ticket compare has no horizontal overflow, and axe reports no serious or critical violations with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storageDesk(page);
    await noOverflow360(page, { dialog: true });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no sale-ticket compare to open, and the storage desk is not axe-clean',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /sale ticket/i }),
    ).toBeVisible();
  });
});
