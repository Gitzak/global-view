# Deploy with Vercel and GitHub

This project uses Next.js API routes and needs a server-capable deployment;
do not export it as a static-only site.

## First deployment

1. Sign in to Vercel with the GitHub account that owns the repository.
2. Choose **Add New → Project**, then import `Gitzak/global-view`. If it is
   missing, grant the Vercel GitHub app access to this repository.
3. Use these settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset | Next.js |
   | Root directory | Repository root (`./`) |
   | Node.js | 22.x |
   | Install command | `npm ci` |
   | Build command | `npm run build` |
   | Output directory | Next.js default (no override) |
   | Production branch | `main` |

4. No environment variables are required for the default experience. The
   install step runs `postinstall` to generate `public/cesium` from the locked
   npm dependency. Do not disable install scripts.
5. Deploy, then check globe loading, zoom, search, point selection, image credits,
   mobile sheets and a shared-view URL on the resulting HTTPS domain.

Choose Hobby for a personal, non-commercial portfolio within its quotas; a Pro
trial is not required. Review current plan and data-provider terms before launch.

## Automatic deployments

After the GitHub repository is connected to Vercel, pushes/merges to `main`
trigger production deployments, whether pushed by the owner or an authorized
collaborator. Other branches and pull requests normally produce previews.
Keep Vercel's Git integration enabled and confirm `main` is the production branch.
No deploy hook, GitHub Actions workflow or committed Vercel token is required.

To update the site from a local checkout:

```sh
npm run typecheck
npm run build
git add <changed-files>
git commit -m "Describe the change"
git push origin main
```

## Optional configuration

- `NEXT_PUBLIC_CESIUM_ION_TOKEN`: enables World Terrain. It is browser-visible;
  restrict it to the deployed origin in Cesium ion.
- `PHOTON_BASE_URL`: optional address/landmark service. Use an instance intended
  for your traffic. Leave unset for country/city search through Open-Meteo.

Set real values in Vercel's environment settings, not in Git. Redeploy after
changing build-time `NEXT_PUBLIC_*` values.

Bookmarks and notes remain in each visitor's browser; they are not synced from
localhost or between devices. Provider in-memory caches are per server instance.

Official guide: https://vercel.com/docs/git/vercel-for-github
