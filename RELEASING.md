# Release process

The normal update feed (`latest-version.txt`) advertises a regular release, not an optional alpha, beta or release candidate. Never advance it before the matching release and verified installation ZIP are published.

1. Prepare a release branch and update the internal version, changelog, README and version-specific release notes.
2. Build the installation ZIP and checksum using `bash scripts/build-installation-zip.sh VERSION`.
3. Require the **Validate installation ZIP** and **Responsive navigation regression** checks to pass for the exact candidate.
4. For a regular release, set its exact version in `.github/stable-release-request.json` and merge the verified branch into main with a merge commit. The **Publish a verified theme regular release** workflow matches the tested parent and package to main, publishes the release, verifies the published assets and only then advances the update feed. It also supports explicit dispatch with a tested commit SHA.
5. For an optional prerelease, use the **Publish a verified theme prerelease** workflow. It does not change the normal update feed.
6. Confirm publication and the advertised version. Never advertise an unavailable version or move the regular feed backwards.

The Protect update feed workflow handles manually published regular releases and ignores prereleases.
