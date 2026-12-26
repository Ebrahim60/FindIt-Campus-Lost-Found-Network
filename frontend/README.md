# FindIt — Dark Liquid Glass Frontend

## Demo mode (default)
This frontend includes an isolated in-memory demo adapter. No backend or database is required.

```bash
npm install
npm run dev
```

Demo mode is enabled by `.env` (`VITE_DEMO_MODE=true`). Use the Demo role switch in the sidebar to switch between Student and Admin. Use **Reset demo data** to restore the sample dataset.

## Backend-connected mode
Set `VITE_DEMO_MODE=false` in `.env`, then run the original Express API on port 5000 (or set `VITE_API_TARGET` for the Vite proxy). The original API paths, request payloads, token storage and response envelope remain in `src/api/client.js`.

```bash
npm run build
npm run preview
```

## Notes
- Demo data lives only in browser memory and resets on refresh.
- Demo mode is for UI review only; it is not an authentication or security boundary.
- Backend-dependent behavior must be verified against the original SQL Server API separately.


## Visual theme
The interface uses a graphite-first Dark Liquid Glass theme with restrained emerald accents, layered neutral glass surfaces, and subtle animated light reflections. The HTML document head uses real line breaks (not escaped `\\n` text).

## Visual and performance notes

- Dark Liquid Glass visual system with graphite/obsidian as the primary surfaces.
- Emerald is reserved for primary/success actions; amber identifies Lost, teal identifies Found, blue identifies edit/search, coral identifies destructive actions, and violet identifies claim actions.
- Glass blur is deliberately restrained and reduced further on smaller screens to keep the interface responsive.
- Fonts are requested once from Google Fonts (DM Sans and Manrope); monospace labels use system fonts.
- Large full-screen animated/noise overlays are disabled. A subtle highlight remains on the hero surface.

## Run locally

```bash
npm install
npm run dev
```

The included `.env` enables the frontend demo adapter. For a real backend connection, set `VITE_DEMO_MODE=false` and configure the existing API environment as required by the original project.


## Visual refresh — A+ pass

- Distinct Lost and Found report cards: Lost uses an amber identity; Found uses a teal identity, each with its own surface tint, type marker, metadata accents and hover glow.
- Shared dark liquid-glass treatment extended across dashboard, browse, details, forms, claims, admin, insights, tables, dialogs and authentication.
- Added restrained page/card entrance motion, hover feedback, button sheen and modal transitions. Respects `prefers-reduced-motion`.
- Kept existing React routes, API calls, auth flow and demo/backend behavior unchanged. No new runtime dependencies.
- Mobile card surfaces avoid expensive backdrop filters for smoother rendering.

## Demo data persistence

In demo mode, reports and claims are stored in browser `localStorage` under `findit_demo_state_v1`. Student and Admin demo roles share the same dataset, so reports created or moderated in one role are visible from the other role. The selected demo role is remembered in `findit_demo_role`. Use **Reset demo data** to restore the starter dataset.
