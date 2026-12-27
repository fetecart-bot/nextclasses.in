# ₹100 lifetime school tuition — prepared release, 27 December 2026

Status: implemented and tested locally; NOT applied to production, NOT deployed, and no real payment/email test has been made. Local browser preview: http://127.0.0.1:5177/#school-tuition . That preview uses disposable fixtures and cannot make charges or send email.

## User-approved rules

- ₹100 once per tuition account for lifetime school tuition, Classes 5–12, including all offered subjects and future higher-class selection when promoted.
- CBSE students and students from all 28 states and eight UTs can select their background. Content is NCERT-based support, not a claim of full state-specific subjects, textbook sequence or exam coverage. School course IDs stay `course-cbse-class-N` internally to preserve materials/history; their public label is NCERT-based school tuition.
- Every tuition account needs the new ₹100 purchase. No existing paid account is automatically granted the new lifetime entitlement. Active 30-day trials and previously purchased calendar-month periods continue until their current expiry; legacy `paid` school accounts without the new entitlement will be directed to ₹100 activation on rollout. This behaviour was explicitly chosen by the owner and must be included in final go-live confirmation.
- Entrance, yoga, languages, ChatGPT and other separately priced courses keep their fees and assignments. Tuition quotas do not limit separately purchased entrance-course access.
- Existing parent email verification and 30-day trial remain available. A parent creates/verifies the account first, then can activate lifetime access immediately or after trial; the same login is kept. No new password is emailed after purchase.
- Existing five daily question, speech and transcription allowances remain, reset on the India date. Lifetime does not mean unlimited AI usage.
- Promotion is authenticated, server-side and only for lifetime accounts, to a higher supported class (maximum 12). It replaces only the active school assignment; earlier material/progress records and separate course enrollments are retained. No downgrade button; support can correct mistakes. The lifetime receipt cannot reset the class when a webhook is replayed.

## Implementation

`src/data/tuitionPricing.ts`: server/client lifetime amount ₹100; historical monthly amounts retained solely for old-order verification. New checkout version `tuition-lifetime-v1` is isolated from generic course and yoga checkout. New orders require the account, matching school assignment and ready database table; repeat lifetime purchases are rejected. Captured payment, order, amount, currency, signature, student and class are verified. The database activation serializes on the student and records a unique payment/order before removing tuition expiry.

`supabase/tuition-lifetime.sql`: additive board/state columns and service-only lifetime membership, payment and promotion records; no automatic conversions, deletion of student accounts, changes to entrance/yoga membership or permission relaxation for browser roles. It also makes late historical monthly callbacks preserve lifetime status.

`api/_tuitionReceiptEmail.ts`: transactional receipt from support@nextclasses.in, with existing login, included scope, limits and exclusions; provider idempotency key and delivery log prevent duplicate receipts. No marketing broadcast has been sent.

Public page, course descriptions, FAQ-style course guide, fee policy, SEO and enrollment verification email now describe the one-time plan. Checkout explicitly labels the NextClasses account password (never the email inbox password), links to new-parent registration and reuses the existing password-recovery flow. Verified new parents can continue directly to ₹100 activation. Signup stores CBSE or state/UT details. Student portal adds promotion selection and reloads the authoritative account after success.

## Validation completed locally

- 38 isolated application tests: fixed ₹100 amount, invalid currencies/status/signatures/identity, disabled/missing database, no duplicate orders, legacy payments, board/state combinations, account access, promotion identity, entrance isolation, roster and reset/trial protections.
- In-memory PostgreSQL (PGlite 0.6.4): migration applied twice, state and CBSE signup, amount/course checks, existing-account no-grandfather rule, activation/promotion/replay, separate enrollments, old monthly callback isolation, quota limits and browser-role denial. All fixtures rolled back; production never connected.
- Real browser UI against local disposable fixture API: signup state selector and missing-state disable, checkout wording, sign-in, Class 8 → Class 9 promotion and immediate refreshed portal; desktop and mobile hero inspected. No real payment, email, AI response or parent record used.
- Daily material generation, draft-save and student-login regression scripts pass; yoga billing checks pass. TypeScript and frontend production build pass; final rerun recorded in the output review file.

## Go-live order — requires final owner approval

1. Review this policy and page, including the impact on existing legacy school accounts. Do not publish a campaign or send pricing emails yet.
2. Apply `supabase/tuition-lifetime.sql` to the intended production project after checking the existing trial/monthly prerequisites. Keep production payment/member records; do not reset or bulk-upgrade accounts.
3. Verify the functions/table schema is ready. The rollback-only SQL check is available but should not run against production without approval; in-memory results already cover it.
4. Configure `NEXTCLASSES_TUITION_LIFETIME_ENABLED=true` for this release. Retain trial registration configuration when signup is offered. Retain the old monthly flag only as historical configuration; new monthly orders are no longer exposed. No new secrets or paid plan are required.
5. Deploy the reviewed commit to the existing website. Verify public ₹100 messaging, signup board/state fields, dedicated payment-order amount, existing-account sign-in and separate entrance/yoga prices. Never make a test charge without specific authorization and a payer completing payment.
6. Save production deployment ID and checks here. Update any recurring marketing/reminder instructions to the new offer only after it is verified live; do not rewrite historical published video records.

Rollback: disable new lifetime checkout if needed. Do not remove/overwrite paid lifetime membership records. Do not blindly revert to old code after accepting lifetime payments, since old code does not understand lifetime accounts; use a forward fix or restore code with lifetime access compatibility.

## Hero asset

Built-in image generation used for an original, fictional learning scene. Final web asset: `public/school-tuition-hero-v1.webp` (~126 KB). Original PNG preserved in `output/2026-12-27-tuition-lifetime/Hero-Original.png` outside this repository. No new voice, music or video was generated.

Prompt: Premium original landscape hero illustration for an Indian school tuition website. Three fictional Indian school learners aged roughly 10–16, one girl and two boys, learning together at a bright desk with notebook and laptop. Natural anatomy and two hands each; thoughtful collaboration. Polished editorial illustration with realistic soft textures, warm daylight and navy/orange/cyan accents. Subtle maths/science motifs, balanced composition and margins for responsive cropping. No text, price, logo, badge, watermark, real school identifiers or affiliation claims. Image sits beside live HTML offer and class selector.
