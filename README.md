# A little something for Neha

A playful proposal mini-app from Ankit, made with plain HTML, CSS, and JavaScript. Neha's three photos are kept locally in `assets/`; there are no packages to install.

## Vercel deployment

The app includes a Vercel API at `/api/responses` that emails answers; no database is used. To receive responses from your Vercel URL:

1. Create a Resend account and verify a sender domain. Resend's test sender can only deliver to the email address associated with your Resend account.
2. In Vercel project settings, add these environment variables: `RESEND_API_KEY` (from Resend), `RESEND_FROM_EMAIL` (an address on your verified domain, such as `Ankit <hello@yourdomain.com>`), and `RESPONSE_EMAIL` (the inbox where you want to receive her answers). Never put the API key in the frontend or commit it to source control.
3. Push or upload the updated project files, including `api/responses.js` and `package.json`, then redeploy.
4. Open your Vercel app URL. If Neha opts in, submitting the final Yes/No emails her three quiz choices, optional note (up to 500 characters), and proposal answer to `RESPONSE_EMAIL`. Check spam if it does not arrive.

The Vercel results page does not keep a copy; delivery is through Resend and your inbox. The API only accepts the app's three predefined quiz questions and valid answers.

## Local development

Run `backend\start-backend.bat`, leave its window open, and visit <http://127.0.0.1:8765/>. The local backend saves opted-in answers to `backend\data\responses.json`, viewable at <http://127.0.0.1:8765/admin>. Neha must use the browser on this same computer for local saving to work.

The app walks through a welcome, daily note, reasons, a no-wrong-answers quiz, an interactive surprise gift, and the proposal. A gentle original melody can be started or paused with the music button. After either proposal choice, Neha can optionally leave a short note or skip it; choosing No is respected without pressure. If she opted in to answer sharing, her note is included with her answers. The note is limited to 500 characters and is disclosed as optional. Saving is optional and disclosed on the welcome screen.
