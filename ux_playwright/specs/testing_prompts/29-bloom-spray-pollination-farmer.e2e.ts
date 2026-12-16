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
 *
 * Analysis (Partially supported): Partially supported - the Apiary desk shows
 * bloom windows, field nectar blackouts, forage gauges and per-colony
 * pollination overlap, the Sprayer care card has a real label pre-flight with
 * blockers, and hive facts carry honey storage temperature, humidity, grade and
 * loss; but no contract card shows the booking share against the conditional
 * remainder, no spray sheet previews the breach it would record, no honey grade
 * chip explains the downgrade, and there is no settlement ticket at all.
 *
 * Results (prompt_results/testing-readiness/bloom-spray-pollination-farmer):
 * source-only audit, runtime not re-probed; the 25% booking share and its
 * invariant, the colony-derived pollination factor, the humid-storage
 * downgrade at harvest and the Night settlement recompute PASS; findings F1
 * high (storage action can upgrade lots from caller input), F2-F3 medium, F4
 * low, F5 info.
 */
const prompt = loadPrompt('testing_prompts/29-bloom-spray-pollination-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An incompatible bloom spray records a breach and changes the payable fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Bloom' }).click();
    await expect(office.getByText('Bloom calendar')).toBeVisible();
    await expect(office.getByText('Field nectar')).toBeVisible();
    test.fail(
      true,
      'gap: bloom lives on the Apiary desk and the label check on the Equipment desk - nothing joins them at the moment of spraying, and no breach chip or fee change is recorded; F2 (medium) shows a bloom-spray breach does not change the booking-only payable, F3 gates the dock on the field flowering at settlement, and F4 counts an unapplied active spray order as a breach',
    );
    await expect(office.getByText(/breach recorded/i)).toBeVisible();
  });

  test('Only the documented booking fee share is paid before delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the booking share (POLLINATION_BOOKING_FEE_SHARE = 0.25) is engine-owned but never shown - no contract card splits the fee into paid share and conditional remainder; the engine itself pays exactly the quarter share and assertApiaryContracts pins it',
    );
    await expect(office.getByText(/booking share/i)).toBeVisible();
    await expect(office.getByText(/conditional remainder/i)).toBeVisible();
  });

  test('The pollination factor comes from colonies present at bloom, not a contract flag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: overlap rows exist only per real hive - there is no pollination factor and no "colonies present at bloom" count behind it; the engine factor is colony-derived (effectiveHives), never a contract flag, though F5 notes a split doubles hive credit',
    );
    await expect(office.getByText(/pollination factor/i)).toBeVisible();
    await expect(office.getByText(/colonies present/i)).toBeVisible();
  });

  test('Humid storage downgrades the honey grade with a visible reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: storage humidity and the stored grade are separate hive-fact numbers with no grade chip and no causal reason line - there is no bottling preview either; F1 (high) also lets the storage action accept caller moisture/humidity/days and re-grade a lot upward, multiplying its value by up to 2.5',
    );
    await expect(office.getByText(/too humid|humidity/i)).toBeVisible();
    await expect(office.getByText(/downgrade/i)).toBeVisible();
  });

  test('Settlement is recomputed from breach, delivery and grade state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Contracts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket for pollination - no payable is recomputed from breach, delivery and grade rows; the engine recompute itself passes (Night derives feeFactor and settlement, posts once under pollinationSettlementOnceKey, and the invariant re-derives the amount)',
    );
    await expect(office.getByText(/recomputed from breach/i)).toBeVisible();
  });

  test('No raw tool name, product id or JSON appears on the spray sheet, honey card or ticket; products and fields are pickers with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray sheet, honey card or settlement ticket - the fields and products are not pickers with human labels anywhere',
    );
    await expect(
      office.getByRole('combobox', { name: /product/i }),
    ).toBeVisible();
  });

  test('The spray sheet shows the label-check result and the breach it would record before Spray is enabled; the contract sheet shows the paid share and the conditional remainder.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The sprayer care card is the real pre-flight surface.
    await expect(office.getByText('Sprayer care')).toBeVisible();
    await expect(office.getByText('Pollinator notices')).toBeVisible();
    test.fail(
      true,
      'gap: the label pre-flight is a read-only card and the spray form has no breach block - there is no contract sheet with paid share and remainder; the pre-flight card itself lists the real buffer, pending-harvest, plant-back and block reasons',
    );
    await expect(office.getByText(/label check/i)).toBeVisible();
    await expect(office.getByText(/conditional remainder/i)).toBeVisible();
  });

  test('Fee, share and grade price carry currency and unit labels; the expected fee is marked as an estimate and an unpublished price says "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await unitsOnNumbers(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no fee, share or grade price on the Apiary desk to label, and no expected-fee estimate',
    );
    await expect(office.getByText(/grade price/i)).toBeVisible();
  });

  test('The spray, bottling and settlement surfaces share one shell, end in a receipt, render at 360 px without overflow and pass axe with no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the spray, bottling and settlement surfaces do not exist, so they have no shared shell or receipts to measure',
    );
    await expect(office.getByText(/bottling receipt/i)).toBeVisible();
  });

  test("A test names the behaviour: an incompatible bloom spray records a breach and the ticket's payable drops by the documented deduction.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket, so no payable can drop by a documented breach deduction (and F2 means a breach would not move the booking-only payable even if it existed)',
    );
    await expect(office.getByText(/documented deduction/i)).toBeVisible();
  });
});
