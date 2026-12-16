import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Disaster-double-recovery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Disaster desk, the damage receipt, the
 * recovery ledger, the aid application, the insurance claim and the response
 * recap.
 *
 * Analysis (Partially supported): Partially supported - the Disaster desk
 * already renders the shared recovery ceiling, the posted total,
 * engine-computed remaining room, aid pools with acre caps and document lists,
 * and an advisory response recap that refuses to invent a letter grade; but it
 * is a read-only board with no damage receipt stamped "applied once", no aid
 * application carrying its own notice, documents and acres, no recovery
 * receipt, and no held finding when a second recovery posts.
 *
 * Results (prompt_results/testing-readiness/disaster-double-recovery-farmer):
 * partially functional, seed 42, runtime not re-probed; damage-once, aid
 * documents, event-loss bounds and the advisory response score are effective;
 * findings F-38-1 high (insurance settlement never nets disaster aid, so both
 * can pay), F-38-2/-3 medium, F-38-4 low.
 */
const prompt = loadPrompt('testing_prompts/38-disaster-double-recovery-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Damage factors apply once, and the receipt is shared by every claim.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    await expect(office.getByText(/\d+ open events?/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no damage receipt - the event card only says which systems are affected, with no per-factor yield/quality line and no "applied once" stamp; the engine does apply damage once through agronomy/harvest and no claim handler mutates the stand',
    );
    await expect(office.getByText(/applied once/i)).toBeVisible();
    await expect(office.getByText(/shared by every claim/i)).toBeVisible();
  });

  test('Combined recovery never exceeds the documented loss bound.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    await expect(office.getByText(/Acre cap \d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F-38-1 (high) - no ledger footer stacks insurance and aid against the documented bound, and the engine cap is not one shared ceiling: an aid claim filed before day 365 sees no settled insurance and can take the full acres x 12,000 cap, then the year-end indemnity pays without subtracting it; F-38-3 (medium) also keys the cap per field scope',
    );
    await expect(office.getByText(/loss bound/i)).toBeVisible();
    await expect(office.getByText(/remaining room/i)).toBeVisible();
  });

  test('Disaster aid requires its own notice, documents and acre cap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    await expect(office.getByText(/Documents /).first()).toBeVisible();
    test.fail(
      true,
      'gap: aid documents are static filed/missing rows on the board - there is no aid application form carrying its own notice checkbox, document checklist and acre field; the engine requires a persisted filing, a 30-day notice, matching documents and bounded acres before aid pays',
    );
    await expect(office.getByText(/needs its own notice/i)).toBeVisible();
    await expect(office.getByText(/documents checklist/i)).toBeVisible();
  });

  test('Event loss is bounded by the campaign parameters.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: no event card states the campaign parameters that bound the event loss - only a campaign id can appear in the hint; the engine bound is real (magnitude ceiling 1.5 effective 1, compound factor 2), though F-38-4 (low) notes eventLossCents can reach 2x the quoted exposure',
    );
    await expect(office.getByText(/campaign parameters/i)).toBeVisible();
  });

  test('A response score mints no cash and erases no loss.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const recap = office.locator('section').filter({ hasText: 'Response recap' }).first();
    await expect(recap).toBeVisible();
    await expect(recap.getByText('advisory', { exact: true })).toBeVisible();
    await expect(
      recap.getByText(
        'Advisory - no payment and no loss removed. The engine grades actions, not dollars.',
      ),
    ).toBeVisible();
    await expect(
      recap.getByText(
        'The response score never mints cash and never erases an unmitigated loss.',
      ),
    ).toBeVisible();
  });

  test('A compounding recovery is flagged as a finding.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: there is no held row or finding banner when a second recovery posts for the same event - the ledger would simply sum the sources; F-38-2 (medium) also leaves non-crop claims without an aggregate annual indemnity cap',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or event/program id appears on the aid, insurance or response surfaces; the event is named by type and day.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The board currently prints tool names as plain text.
    await expect(office.getByText(/next read: /)).toBeVisible();
    test.fail(
      true,
      'gap: enabling tool names are printed raw ("next read:", "via") and the event is not named by type and day without an id',
    );
    await expect(office.getByText(/via /).first()).toBeVisible();
    await plainLanguage(page);
    await expect(office.getByText(/named by type and day/i)).toBeVisible();
  });

  test('The acre field is whole-number, bounded by the program cap, defaulted to the affected acres, and unit-labelled "(acres)"; a missing ceiling or remaining-room figure reads "unavailable", never 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Acre cap \d+ ac/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no acre input defaulted to the affected acres - the cap is a read-only number taken from the first aid kind, and a missing room figure is not stated as unavailable',
    );
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
  });

  test('The ledger shows each recovery source, the total against the ceiling and the remaining room before any commitment, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit button and no ledger footer reading insurance + aid = total of bound with remaining room - only posted and remaining per filed event, which F-38-1 shows can over-recover in filing order',
    );
    await expect(office.getByText(/ceiling/i).first()).toBeVisible();
    await expect(office.getByText(/remaining room/i)).toBeVisible();
  });

  test('Every recovery action ends in an in-dialog receipt stating the source, amount posted or reduced, and the new remaining room.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: the desk is read-only with no buttons, so no recovery action can end in a receipt panel with source, amount and new remaining room',
    );
    await expect(
      office.getByRole('button', { name: /Back to ledger/i }),
    ).toBeVisible();
  });

  test('The claim, aid and response forms share one shell; Escape closes with a discard guard and returns focus to the invoking card.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Disaster recovery')).toBeVisible();
    test.fail(
      true,
      'gap: there is no claim, aid or response form shell with a discard guard',
    );
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the ledger and aid checklist do not overflow horizontally, and an axe scan of the ledger and aid form reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no recovery ledger or aid form to measure - only the Disaster desk can be checked',
    );
    await expect(office.getByText(/aid checklist/i)).toBeVisible();
  });

  test('A test names the behaviour: stacking insurance and aid past the documented bound reduces aid and the ledger shows the ceiling.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Aid pools')).toBeVisible();
    test.fail(
      true,
      'gap: no insurance or aid can be stacked from the UI, so the reduction and the ceiling line cannot be observed; F-38-1 means stacking can also pay twice when aid is filed before settlement',
    );
    await expect(office.getByText(/aid is reduced/i)).toBeVisible();
    await expect(office.getByText(/ceiling/i).first()).toBeVisible();
  });
});
