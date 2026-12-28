<<<<<<< HEAD
# CI and deployment

## Continuous integration

GitHub Actions runs JobRadar CI on pushes to main and pull requests targeting main.
It checks Python syntax and names with Ruff, runs the existing pytest suite with
a PostgreSQL service, builds the backend Docker image, checks frontend JavaScript,
typechecks the Expo app, and parses the n8n exports. Empty workflow placeholders
produce warnings. The required ingestion and mobile scan exports must be valid.

## Production deployment

1. Connect the GitHub repository to a Render Web Service. Use Docker and set
   the service root directory to Backend. Provision PostgreSQL and set
   DATABASE_URL to a SQLAlchemy URL using postgresql+psycopg://. Set
   ALLOWED_ORIGINS to the exact HTTPS frontend origin. Configure any other
   backend environment variables needed by your deployment.
2. Connect the repository to Vercel. Set Root Directory to frontend, Framework
   Preset to Other, Build Command to node generate-config.cjs, and Output
   Directory to . . Set JOBRADAR_API_BASE_URL to the public HTTPS backend URL
   ending in /api/v1. The build writes config.js for the browser.
3. Disable automatic production deploys in Render and Vercel so the GitHub
   workflow controls production deployment. Create a Render deploy hook and a
   Vercel deploy hook for main. See the provider settings for hook creation.
4. In GitHub Settings > Secrets and variables > Actions, add repository secrets
   RENDER_DEPLOY_HOOK_URL and VERCEL_DEPLOY_HOOK_URL. Keep both URLs private.
5. Merge to main. After a successful push CI run, JobRadar CD requests a
   deployment. Render receives the tested commit SHA. The Vercel hook deploys
   its configured branch, so CD checks that main still points to the tested
   commit before triggering the hooks. Check both provider dashboards for
   deployment completion.

The local n8n and Ollama services require their own hosting and configuration
for a cloud deployment. The mobile app uses EXPO_PUBLIC_API_URL to point at
the deployed API. This pipeline typechecks mobile code and does not publish
app-store builds.

The API currently has no user authentication. Add authentication and restrict
write and scan endpoints before exposing them publicly. Run database migrations
as part of a production release when the schema changes.

## API authentication

Set REQUIRE_API_KEY=true and JOBRADAR_API_KEY to a random secret of at least
32 characters on the backend. Health remains public. Other /api/v1 endpoints
require the X-API-Key header. Without the flag or a key, local development
remains open. Never put the key in frontend build variables or EXPO_PUBLIC values.

Enter the key in the web or mobile Connect form. It is held in memory until
the page or app closes. For n8n, create an HTTP Header Auth credential named
JobRadar API Key with header X-API-Key and select it on each JobRadar HTTP
Request node after importing the workflows. Configure the n8n backend URLs
for the deployed API and ensure the services can reach each other.
=======
# CI and deployment

## Continuous integration

GitHub Actions runs JobRadar CI on pushes to main and pull requests targeting main.
It checks Python syntax and names with Ruff, runs the existing pytest suite with
a PostgreSQL service, builds the backend Docker image, checks frontend JavaScript,
typechecks the Expo app, and parses the n8n exports. Empty workflow placeholders
produce warnings. The required ingestion and mobile scan exports must be valid.

## Production deployment

1. Connect the GitHub repository to a Render Web Service. Use Docker and set
   the service root directory to Backend. Provision PostgreSQL and set
   DATABASE_URL to a SQLAlchemy URL using postgresql+psycopg://. Set
   ALLOWED_ORIGINS to the exact HTTPS frontend origin. Configure any other
   backend environment variables needed by your deployment.
2. Connect the repository to Vercel. Set Root Directory to frontend, Framework
   Preset to Other, Build Command to node generate-config.cjs, and Output
   Directory to . . Set JOBRADAR_API_BASE_URL to the public HTTPS backend URL
   ending in /api/v1. The build writes config.js for the browser.
3. Disable automatic production deploys in Render and Vercel so the GitHub
   workflow controls production deployment. Create a Render deploy hook and a
   Vercel deploy hook for main. See the provider settings for hook creation.
4. In GitHub Settings > Secrets and variables > Actions, add repository secrets
   RENDER_DEPLOY_HOOK_URL and VERCEL_DEPLOY_HOOK_URL. Keep both URLs private.
5. Merge to main. After a successful push CI run, JobRadar CD requests a
   deployment. Render receives the tested commit SHA. The Vercel hook deploys
   its configured branch, so CD checks that main still points to the tested
   commit before triggering the hooks. Check both provider dashboards for
   deployment completion.

The local n8n and Ollama services require their own hosting and configuration
for a cloud deployment. The mobile app uses EXPO_PUBLIC_API_URL to point at
the deployed API. This pipeline typechecks mobile code and does not publish
app-store builds.

The API currently has no user authentication. Add authentication and restrict
write and scan endpoints before exposing them publicly. Run database migrations
as part of a production release when the schema changes.

## API authentication

Set REQUIRE_API_KEY=true and JOBRADAR_API_KEY to a random secret of at least
32 characters on the backend. Health remains public. Other /api/v1 endpoints
require the X-API-Key header. Without the flag or a key, local development
remains open. Never put the key in frontend build variables or EXPO_PUBLIC values.

Enter the key in the web or mobile Connect form. It is held in memory until
the page or app closes. For n8n, create an HTTP Header Auth credential named
JobRadar API Key with header X-API-Key and select it on each JobRadar HTTP
Request node after importing the workflows. Configure the n8n backend URLs
for the deployed API and ensure the services can reach each other.
>>>>>>> 627fa8ab (deployment add to JobRadar)
