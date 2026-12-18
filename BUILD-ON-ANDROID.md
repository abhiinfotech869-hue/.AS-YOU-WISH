# Build AS YOU WISH on Android

You do not need to edit the code to publish the project.

1. Download `AS-YOU-WISH-COMPLETE-PROJECT.zip`.
2. Extract it in ZArchiver.
3. In the extracted folder, open `public/models` and add the two `.glb` character files. If the folder is not visible in GitHub's upload picker, create it by uploading the files with their full folder path.
4. In Chrome, open your GitHub repository.
5. Use **Add file → Upload files** and select the project contents (not the outer folder itself). Keep `src`, `server`, `public`, and `.github` folders.
6. Commit to `main`.
7. In GitHub repository **Settings → Pages**, set Source to **GitHub Actions**.
8. Open **Actions** and check that `Deploy AS YOU WISH to GitHub Pages` completes.

If you later change code, upload the changed files and commit again. GitHub Actions rebuilds the site.

Multiplayer needs an additional Node server deployment. A GitHub Pages deployment alone is single-player.
