# Procurement section

The procurement workspace is its own app, `h9y-procurement/web`, served on
prc.h9y.ai. This app carries no procurement pages; it only links to that app.

What stays here, in `src/extensions/registry/`:

- `procurementManifest.js`: the «Закупки» menu item and the permission
  (`CARD_READ`) that shows it.
- `ExtensionContext.jsx`: asks `GET /v1/extensions` which sections the signed-in
  person may use, with the organization header from `organization.js`.
- `buyerMode.js` and `useProcurementOnly.js`: a buyer whose procurement service
  answers `platformAccess: false` is sent from platform pages to the
  procurement app. An unknown answer keeps the platform open.

The section exists only where `VITE_PROCUREMENT_APP_URL` is set (`.env.aaa`:
`https://prc.h9y.ai`). Then the menu item and every `/procurement/...` address
open the same page in the procurement app, so links in letters, the chat and
bookmarks keep working. Without it the platform has no procurement section and
`/procurement` leads to the start page: the platform works fully without the
procurement module.

The procurement workspace, its fixtures for visual development and the offline
demo live in `h9y-procurement/web` (see its README and the root
`docker-compose.demo.yml`).
