# ARCH — Initial Prototype Handoff

## What this starter includes
- Responsive ARCH homepage and repository layout
- Supabase email/password sign-in and account creation
- Research search using PostgreSQL full-text search over title, abstract, authors, and keywords
- Filters for strand, academic year, and category
- Research cards and private-document links using signed URLs
- Starter SQL schema with Row Level Security enabled

This is a foundation, not a complete production system. It does not yet include an administrator dashboard, role management, research submission workflow, comments, PDF text extraction, or production deployment review.

## 1. Requirements
- A computer with a code editor (Visual Studio Code recommended)
- A GitHub account
- A Supabase account and project
- Internet access

## 2. Configure Supabase
1. Create a Supabase project.
2. Open SQL Editor.
3. Run `supabase/schema.sql`.
4. Open Project Settings / API Keys and copy the Project URL and publishable key.
5. Open `js/supabase-config.js` and replace the two placeholder values.
6. In Supabase Authentication settings, review the sign-up and email-confirmation settings. For a school deployment, do not leave unrestricted account creation enabled without school approval.
7. In Storage, create a bucket named `research-documents` and make it PRIVATE. Store approved papers under an `approved/` folder (for example `approved/2025-2026/paper.pdf`). The SQL starter includes a read policy for signed-in users on that folder.
8. Do not upload actual student research until the school has authorized its use and publication.

## 3. Run locally
The easiest option is the VS Code Live Server extension:
1. Open this folder in VS Code.
2. Open `index.html` with Live Server.
3. Create a test account or sign in.
4. If email confirmation is enabled, confirm the account first.
5. The fictional DEMO record should appear after sign-in if the SQL setup succeeded.

You can also use another local static server. Opening the HTML file directly with `file://` may cause authentication redirect or browser-origin issues.

## 4. Publish with GitHub Pages
1. Create a GitHub repository (for example, `ARCH`).
2. Upload the contents of this folder; `index.html` must be at the repository root.
3. In repository Settings > Pages, choose deployment from the `main` branch and `/ (root)`.
4. Save and wait for deployment.
5. In Supabase Authentication URL Configuration, add the published GitHub Pages URL to the allowed redirect URLs. For a project site, it will look like `https://YOUR-USERNAME.github.io/ARCH/`.
6. Test sign-in, search, filters, and document access on the published URL.

## 5. Security notes
- The browser may contain the Supabase Project URL and publishable key. Never put a secret key, service-role key, or database password in frontend files or GitHub.
- RLS is enabled on the research table. The starter policy permits authenticated users to read approved records only.
- The starter intentionally does not grant all signed-in users permission to upload, edit, approve, or delete research.
- The document bucket should remain private. The app creates short-lived signed URLs for approved records.
- Before production, implement and test admin roles and storage policies. Do not rely on hiding buttons as a security measure.
- Follow school approval and the Data Privacy Act requirements. Avoid publishing personal student data without authorization.

## 6. Handoff tasks for the group
Suggested next assignments:
1. UI/UX: refine the visual design and add a research details page.
2. Frontend: improve search results, pagination, and accessibility.
3. Database: normalize authors/keywords if needed and design role-based access.
4. Backend/security: implement admin-only upload, approval, and storage policies.
5. Document team: collect only authorized papers and verify metadata.
6. QA: test with student, admin, signed-out, and unauthorized accounts.

## 7. Known limitations
- Search uses PostgreSQL full-text search, not semantic/AI search.
- The first version uses a simple email/password sign-in.
- No admin dashboard or self-service submission process is included.
- The demo record is fictional and must be replaced or removed before any real presentation.
- PDF.js is not included yet. Full-text searching uploaded PDF files requires a separate extraction and indexing workflow.

## Updated sign-in page

The sign-in screen has been redesigned to follow the supplied ARCH reference:
- White page with a compact header and ARCH wordmark.
- Centered sign-in card with navy heading and rounded fields.
- Purple primary action and Google sign-in button.
- Sign-in / create-account mode switch.
- Forgot-password email flow.
- Responsive layout for smaller screens.

### Authentication setup notes

- Email/password sign-in and account creation use Supabase Auth.
- The "Remember me" checkbox selects browser local storage when checked and session storage when unchecked.
- The Google button calls Supabase Google OAuth. To enable it, configure Google as an Auth provider in Supabase and add the correct authorized redirect URLs in Supabase Auth URL Configuration and your Google OAuth client.
- Password reset uses Supabase's email reset flow. Add the deployed site URL to Supabase's allowed redirect URLs.
- The Google button will return a configuration error until the Google provider is enabled. This is expected; it is not a visual-only button.
- Test authentication locally and on the deployed GitHub Pages URL. GitHub Pages URLs are case-sensitive and the redirect URL must match the deployed path.
