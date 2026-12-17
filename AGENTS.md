# Architecture rules

- Walking routes and their main-road via coordinates live precomputed in src/lib/routes.ts (OSRM foot, fetched once); never call routing APIs at runtime, because the app must not depend on a public routing server. Restaurant walking summaries derive from those route distances to avoid stale duplicated times.
- Kakao SDK loading and Places lookups live in src/lib/kakao.ts (browser-only, called from effects) so the lazy map module stays out of the SSR graph.
- Shared visual roles, gradients and shadows are defined as semantic tokens in src/styles.css and exposed through Button variants so page and map styling remain theme-consistent.
- Map selection and routes are driven only by numbered map pins; header voting uses an independent reducer and existing RPC/storage, keeping information browsing separate from vote confirmation.
- Map-fit padding reserves only the active detail panel using the actual map height on mobile; observe map-container resizing so header expansion cannot stale the map viewport.
- Map fitting uses the browser-safe map-fit module to enforce minimum geographic extents, finite viewport insets and bounded SDK zoom levels; include origin and destination on both selection and resize to keep short routes stable.
- Candidate selection and submission are sibling Button controls inside a pill group, never nested buttons, to keep inline confirmation accessible.
- Enforce vote immutability atomically with INSERT ON CONFLICT DO NOTHING before updating counts; regression-test the applied SQL in isolated PGlite rather than submitting production votes.
- Synchronize the device choice through the read-only my_vote RPC before enabling voting; localStorage is a cache, so server resets cannot leave devices locked in stale results.
