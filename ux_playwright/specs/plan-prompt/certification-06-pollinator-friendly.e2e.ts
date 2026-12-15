import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Pollinator-friendly certification - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Make the farm pollinator-friendly" card
 * when hives or flowering crops appear; a habitat step; a spray-safety warning
 * before a risky application; a records reminder.
 *
 * Analysis (Partially supported): Pollinator Friendly appears as a row in the
 * Certification desk table, the Apiary desk shows hives with drift geometry
 * and pollination overlap, the sprayer hygiene card publishes the label buffer
 * and the distance to a sensitive site, and the pest triage warns about
 * spraying at bloom near hives, but there is no pollinator certification card,
 * no two-stream Habitat/Spray-practice checklist, no habitat map layer or
 * buffer ring, no spray-ticket form tied to the claim, and the premium is only
 * reported inside a sale result.
 */
const prompt = loadPrompt('plan-prompt/certification-06-pollinator-friendly.md');

async function openCertification(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Certification');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain the two evidence streams: habitat work and low-drift spray practice.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the two evidence streams are not modelled in the UI at all - the pollinator program demands one annual record (certifications.json:135) and the engine checks covered-crop habitat (certifications.ts:495-510); neither "Habitat" nor "Spray practice" is rendered with its own checklist and count',
    );
    await expect(office.getByText('Habitat', { exact: true })).toBeVisible();
    await expect(office.getByText('Spray practice', { exact: true })).toBeVisible();
  });

  test('Buffer distance is visible on the map and as text.', async ({ page }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: the buffer is a number in a spray card, not a place - sprayer-hygiene-card.tsx prints metres required and metres to a sensitive site, but no map layer draws a ring and the Certification desk shows no buffer text',
    );
    await expect(
      office.getByText(/Buffer \d+ metres, below the \d+ metre minimum/),
    ).toBeVisible();
  });

  test('A risky spray warns before commitment and names the hazard.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: no spray-safety card names the hazard (bee-toxic product, bloom stage, wind, buffer) before a spray is committed - the only pollinator warning is bloom/hive copy in the pest triage wizard (pest-triage-wizard.tsx:199-200), with no named alternatives',
    );
    await expect(office.getByText(/choose a low-drift window/)).toBeVisible();
  });

  test('The premium appears only with complete records and eligible outlets.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: the premium has no pre-sale story - it is resolved inside the sale (certifications.ts:1050-1200) and only reported in the result (market-channels.ts:1354-1362), so the desk shows no premium line, no ineligible-outlet reason and no eligible alternatives',
    );
    await expect(office.getByText(/premium/i).first()).toBeVisible();
  });

  test('Audit and suspension are persistent and recoverable.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: an audit is only a "% audit" badge in the credentials table (certification-desk.tsx:981-985); no audit panel, suspension banner or reinstatement path is rendered',
    );
    await expect(office.getByText(/reinstatement/i)).toBeVisible();
  });

  test('The fee and obligations are shown before applying.', async ({ page }) => {
    const office = await openCertification(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(office.getByText('Program application')).toBeVisible();
    await expect(office.getByText('Checklist')).toBeVisible();
    test.fail(
      true,
      'gap: the guided application shows a program/acres/review shell but no pollinator fee or obligations block before applying - fee, both streams, audit chance and the buffer rule are not on screen',
    );
    await expect(office.getByText(/Habitat and spray records are required/)).toBeVisible();
  });

  test('Duplicate applications never charge twice.', async ({ page }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: no duplicate-application notice or existing-status link exists on the certification desk - the engine rejects a repeated requestKey or identical brief (consultation.ts:418-449), but requestKey hides under More arguments',
    );
    await expect(office.getByText(/no second charge/i)).toBeVisible();
  });

  test('Field, work kind, drift class and product are picked from lists; area and wind are bounded and unit-labelled; buffer distance is computed and read-only.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: there is no habitat or spray-ticket form at all - field, work kind, drift class and product pickers, acre bounds, a wind unit and a computed read-only buffer have no surface',
    );
    await expect(office.getByLabel(/drift class/i)).toBeVisible();
  });

  test('Apply and each ticket end in an in-dialog receipt that shows the stream counts and the buffer status at that moment.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: the receipt stage exists (action-dialog.tsx:86-90) but carries no pollinator content - no apply receipt with stream counts and no ticket receipt with the buffer status at that moment',
    );
    await expect(office.getByText(/stream counts/i)).toBeVisible();
  });

  test('An unknown buffer reads "not checked", never zero risk, and a risky spray is warned about before commitment with named alternatives.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification hub')).toBeVisible();
    test.fail(
      true,
      'gap: an unknown buffer is not treated as risk - the spray card prints "distance Not published" as plain text (sprayer-hygiene-card.tsx:186-188), not "not checked - hive location unknown" held at amber, and no named alternatives are offered',
    );
    await expect(office.getByText(/not checked/i)).toBeVisible();
  });

  test('Each stream shows its own count, and an incomplete apply names the stream it is missing.', async ({
    page,
  }) => {
    const office = await openCertification(page);
    await expect(office.getByText('Certification programs')).toBeVisible();
    test.fail(
      true,
      'gap: no per-stream "X of Y" counts are rendered, and the apply step cannot name an incomplete stream - the catalog models one annual record requirement only (certifications.json:135)',
    );
    await expect(office.getByText(/Habitat \d+ of \d+/)).toBeVisible();
  });

  test('At 360 px the checklists and map text list do not overflow horizontally, and axe is clean with the ticket form open.', async ({
    page,
  }) => {
    await openCertification(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no spray-ticket form to open - the stream checklists and map text list do not exist, so axe and the 360 px stack can only be checked on the certification desk itself',
    );
    await expect(page.getByRole('dialog', { name: /ticket/i })).toBeVisible();
  });
});
