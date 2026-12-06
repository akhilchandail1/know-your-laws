// One place for the review-status wording. Change REVIEW to 'lawyer-reviewed' once a lawyer has signed off.
export const REVIEW = 'ai-drafted';
export const NOTICES = {
  'ai-drafted': 'AI-drafted explanations — not legal advice. Law text is reproduced from official government sources; always check the official source before relying on it.',
  'lawyer-reviewed': 'Explanations reviewed by lawyers. Law text is reproduced from official government sources; for your own case, consult a lawyer.',
};
export const NOTICE = NOTICES[REVIEW];
export const SOURCES = {
  indiacode: 'https://indiacode.gov.in',
  constitution: 'https://www.legislative.gov.in/static/uploads/2025/07/c9fe9c9b6840524844316f74bb1c556c.pdf',
};
// Google Analytics 4 measurement ID (looks like 'G-XXXXXXXXXX'). Leave empty to disable analytics entirely.
export const GA_ID = '';
// Google Tag Manager container ID ('GTM-XXXXXXX'). The GA4 tag itself is configured inside Tag Manager. Leave empty to disable.
export const GTM_ID = 'GTM-N4CXTG3R';
