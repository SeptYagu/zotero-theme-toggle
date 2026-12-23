# Verified release (maintainers)

The regular maintenance check is separate: when a new Zotero host or plugin fix is available, test in a disposable native Zotero install and commit the source plus evidence. Do not widen compatibility based only on a version string.

To release, update `.github/theme-release.json` on main with the exact already-committed source, expected final XPI digest, previous package digest, and pinned official Linux host versions/digests. The feature host exercises bilingual controls, multiple real windows, a PDF and a cold restart. Start with `publish: false`. See read-only CI reports. After a green preflight, set `publish: true`; this reruns native tests before issuing a single repository-scoped write token in a separate job. Manual dispatch defaults to dry run. Never put secrets in that file.

The publishing job accepts only the tested artifact from the same run, verifies the immutable source/tag and checksums, and builds a draft Release before releasing its attachment. An anonymous re-download must match before updating the feed; the old feed stays in place on failure. Re-running the same request reuses a matching release. A divergent tag, digest, superseded request or changed feed stops the job. No PAT, repository security changes or permissions beyond this repository's contents are required.
