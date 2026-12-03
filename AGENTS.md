<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep catalog and order validation in browser-safe shared modules; store all money as integer cents to avoid rounding drift.
- Read the public catalog through a publishable server client, and create orders through a validated server function that rechecks database prices before saving and notifying.
- Authorize administration through protected user_roles and a service-only email allowlist; never trust browser state or user metadata for access.
- Preserve original orders and record changes with a database trigger so every editing path maintains an audit trail.
- Store uploaded product media in a private bucket and generate short-lived public-catalog media links only for active products because public buckets are blocked by workspace policy.
- Aggregate dashboard metrics in an authenticated SQL function and paginate order lists to avoid Data API row limits.
- Company public info lives in single-row public.business_settings (id='main'); private config like the Data Crazy webhook lives in public.private_settings, admin/service-only — never expose it to the browser.
