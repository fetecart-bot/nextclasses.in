# Mobile-first parent enrolment — 31 December 2026

Parents create a school account with an Indian mobile number and a NextClasses password. There is no signup email/SMS OTP and no new SMS service. The mobile number is an account identifier, not a verified claim of SIM ownership. Existing email/username accounts and separately purchased entrance/yoga courses remain supported.

The account starts with the existing 30-day school trial and assigned class/board. Lifetime activation remains ₹100 once, bound to the authenticated student ID and server-verified Razorpay order; no payment or access is granted merely from a browser flag.

A random private recovery code is shown once and can be downloaded. Only a keyed hash is stored server-side. Reset requires the mobile number plus that code and atomically rotates the code and password. The number alone cannot reset an account. A lost code requires a previously verified email reset or support identity review; Tara must never ask for passwords/recovery codes.

Email is optional in the portal. The parent explicitly requests material delivery and verifies their own email before it is attached to the account. Changing an already attached email requires support; accounts are never silently merged. Existing material publishing/dispatch approval rules remain in place. No messages are sent to email-less accounts.

## Database and limits

Apply `supabase/mobile-school-signup.sql` before the application release. It adds server-only recovery, contact-email verification and request-limit records, allows null account email, and adds a false-by-default mobile-login marker. All new tables have RLS and browser-role privileges revoked. Existing rows, payment receipts, passwords and enrolments are preserved.

Registration has a persistent initial abuse ceiling of 5 new accounts per network per India day and 100 total per India day. Network identifiers are keyed hashes, never raw IPs. Recovery requests are bounded per network/account, email resends have cooldowns/attempt limits, and the existing mail budget remains enforced. These are initial safety limits, not capacity measurements; review before a larger promotion.

## Validation

Mocked handler tests cover input validation, duplicate failure, private recovery storage/rotation, no signup SMS/email, authenticated email consent and failed provider sends. Rollback-only production database checks cover account/course creation, duplicates, recovery reuse denial, email ownership confirmation and private RPC grants. No fixture account is retained and no payment/email/call is made by these checks. Existing payment, password-reset, access and admin-roster regression tests pass. An isolated phone-sized Hindi browser checks signup, both password eyes, recovery download, phone-only ₹100 checkout, optional email after portal, reload and password recovery.

The legacy welcome-chat overlay is suppressed for mobile accounts. Account settings scroll with the portal body, promotion controls are collapsed by default, and Hindi controls/catalogue text use static local translations. Approved lesson bodies and recorded lesson languages are not automatically translated.
